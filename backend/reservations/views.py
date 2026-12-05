from django.db import transaction
from django.db.models import Sum, F, DecimalField, ExpressionWrapper
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from listings.models import FoodListing
from listings.permissions import IsBusiness
from .models import Reservation
from .serializers import ReservationSerializer


def release_overdue():
    """Lazy cleanup: reservations not collected before pickup_end become no_show."""
    Reservation.objects.filter(
        status='active', listing__pickup_end__lt=timezone.now()
    ).update(status='no_show')


class ReserveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.role not in ('buyer', 'charity'):
            return Response({'detail': 'Only buyers and charities can reserve.'}, status=403)

        try:
            qty = int(request.data.get('quantity', 1))
        except (TypeError, ValueError):
            return Response({'detail': 'Invalid quantity.'}, status=400)

        with transaction.atomic():
            try:
                listing = FoodListing.objects.select_for_update().get(
                    pk=request.data.get('listing'))
            except (FoodListing.DoesNotExist, ValueError, TypeError):
                return Response({'detail': 'Listing not found.'}, status=404)

            if qty < 1 or not listing.is_active() or listing.quantity < qty:
                return Response({'detail': 'Not enough left or listing expired.'}, status=400)

            listing.quantity -= qty
            if listing.quantity == 0:
                listing.status = 'reserved'
            listing.save()

            reservation = Reservation.objects.create(
                listing=listing, reserved_by=request.user, quantity=qty)

        return Response(ReservationSerializer(reservation).data, status=201)


class MyReservationsView(generics.ListAPIView):
    serializer_class = ReservationSerializer

    def get_queryset(self):
        release_overdue()
        return Reservation.objects.filter(
            reserved_by=self.request.user
        ).select_related('listing__business').order_by('-created_at')


class ConfirmPickupView(APIView):
    permission_classes = [IsBusiness]

    def post(self, request):
        release_overdue()
        code = str(request.data.get('code', '')).strip()
        try:
            profile = request.user.businessprofile
        except Exception:
            return Response({'detail': 'No business profile.'}, status=400)

        r = Reservation.objects.filter(
            pickup_code=code, status='active', listing__business=profile
        ).select_related('listing').first()

        if not r:
            return Response({'detail': 'Invalid or expired code.'}, status=404)

        r.status = 'collected'
        r.save()
        return Response({'detail': f'Confirmed: {r.quantity} x {r.listing.title}'})


class BusinessDashboardView(APIView):
    permission_classes = [IsBusiness]

    def get(self, request):
        release_overdue()
        try:
            profile = request.user.businessprofile
        except Exception:
            return Response({'detail': 'No business profile.'}, status=400)

        listings = FoodListing.objects.filter(business=profile).order_by('-created_at')
        reservations = Reservation.objects.filter(
            listing__business=profile
        ).select_related('listing', 'reserved_by').order_by('-created_at')

        collected = reservations.filter(status='collected')
        meals = collected.aggregate(t=Sum('quantity'))['t'] or 0
        revenue = collected.aggregate(
            t=Sum(ExpressionWrapper(
                F('quantity') * F('listing__discounted_price'),
                output_field=DecimalField(),
            ))
        )['t'] or 0

        return Response({
            'business_name': profile.name,
            'meals_saved': meals,
            'revenue': float(revenue),
            'live_listings': sum(1 for l in listings if l.is_active()),
            'waiting_pickup': reservations.filter(status='active').count(),
            'no_shows': reservations.filter(status='no_show').count(),
            'listings': [{
                'id': l.id, 'title': l.title, 'quantity': l.quantity,
                'status': l.status, 'live': l.is_active(),
                'expires_at': l.expires_at,
            } for l in listings],
            'reservations': [{
                'id': r.id, 'title': r.listing.title,
                'buyer': r.reserved_by.username,
                'quantity': r.quantity, 'status': r.status,
                'created_at': r.created_at,
            } for r in reservations],
        })
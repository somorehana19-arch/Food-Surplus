from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError

from .models import FoodListing, BusinessProfile, CharityProfile
from .permissions import IsBusiness
from .serializers import FoodListingSerializer


class ListingListView(generics.ListAPIView):
    serializer_class = FoodListingSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        now = timezone.now()
        qs = FoodListing.objects.filter(
            status='available', expires_at__gt=now, quantity__gt=0
        ).select_related('business')

        user = self.request.user
        verified_charity = (
            user.is_authenticated and user.role == 'charity'
            and CharityProfile.objects.filter(user=user, is_verified=True).exists()
        )
        if not verified_charity:
            # free listings are hidden from everyone else for the first 30 minutes
            qs = qs.filter(
                Q(is_free_for_charity=False)
                | Q(created_at__lte=now - timedelta(minutes=30))
            )
        return qs.order_by('expires_at')


class ListingCreateView(generics.CreateAPIView):
    serializer_class = FoodListingSerializer
    permission_classes = [IsBusiness]

    def perform_create(self, serializer):
        try:
            profile = self.request.user.businessprofile
        except BusinessProfile.DoesNotExist:
            raise ValidationError('Create your business profile first.')
        serializer.save(business=profile)
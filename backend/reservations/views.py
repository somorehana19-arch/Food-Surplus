import logging
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.db.models import Sum, F, DecimalField, ExpressionWrapper
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt

from rest_framework import generics, permissions
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from listings.models import FoodListing
from listings.permissions import IsBusiness
from .models import Reservation
from .serializers import ReservationSerializer
from .mpesa import initiate_stk_push, normalize_phone, query_stk_status


logger = logging.getLogger(__name__)

PAYMENT_HOLD_MINUTES = 10


def return_food_to_listing(reservation, now):
    """Give the held quantity back to the listing (call inside a transaction)."""
    listing = FoodListing.objects.select_for_update().get(pk=reservation.listing_id)
    listing.quantity += reservation.quantity
    listing.status = "available" if listing.expires_at > now else "expired"
    listing.save(update_fields=["quantity", "status"])


def release_overdue():
    now = timezone.now()

    overdue_ids = Reservation.objects.filter(
        status="pending_payment",
        payment_status="pending",
        payment_expires_at__lte=now,
    ).values_list("id", flat=True)

    for reservation_id in overdue_ids:
        with transaction.atomic():
            reservation = Reservation.objects.select_for_update().filter(
                id=reservation_id,
                status="pending_payment",
                payment_status="pending",
                payment_expires_at__lte=now,
            ).first()

            if not reservation:
                continue

            return_food_to_listing(reservation, now)

            reservation.status = "cancelled"
            reservation.payment_status = "failed"
            reservation.save(update_fields=["status", "payment_status"])


class ReserveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.role not in ("buyer", "charity"):
            return Response({"detail": "Only buyers and charities can reserve."}, status=403)

        try:
            qty = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"detail": "Invalid quantity."}, status=400)

        if qty < 1:
            return Response({"detail": "Quantity must be at least 1."}, status=400)

        release_overdue()

        with transaction.atomic():
            try:
                listing = FoodListing.objects.select_for_update().get(
                    pk=request.data.get("listing")
                )
            except (FoodListing.DoesNotExist, ValueError, TypeError):
                return Response({"detail": "Listing not found."}, status=404)

            now = timezone.now()

            if not listing.is_active() or listing.quantity < qty:
                return Response(
                    {"detail": "Not enough food available or listing expired."},
                    status=400,
                )

            listing.quantity -= qty

            if listing.quantity == 0:
                listing.status = "reserved"

            listing.save(update_fields=["quantity", "status"])

            reservation = Reservation.objects.create(
                listing=listing,
                reserved_by=request.user,
                quantity=qty,
                status="pending_payment",
                payment_status="pending",
                payment_expires_at=now + timedelta(minutes=PAYMENT_HOLD_MINUTES),
            )

        return Response(ReservationSerializer(reservation).data, status=201)


class MyReservationsView(generics.ListAPIView):
    serializer_class = ReservationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        release_overdue()
        return Reservation.objects.filter(
            reserved_by=self.request.user
        ).select_related(
            "listing", "listing__business"
        ).order_by("-created_at")


class InitiatePaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, reservation_id):
        try:
            phone = normalize_phone(request.data.get("phone", ""))
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=400)

        with transaction.atomic():
            reservation = Reservation.objects.select_for_update().select_related(
                "listing"
            ).filter(
                id=reservation_id,
                reserved_by=request.user,
            ).first()

            if not reservation:
                return Response({"detail": "Reservation not found."}, status=404)

            if reservation.payment_status == "paid":
                return Response({"detail": "Already paid."}, status=400)

            if reservation.status != "pending_payment":
                return Response({"detail": "Reservation is not awaiting payment."}, status=400)

            if reservation.payment_expires_at <= timezone.now():
                return Response({"detail": "Payment hold expired. Please reserve again."}, status=400)

            listing = reservation.listing

            if listing.is_free_for_charity and request.user.role == "charity":
                reservation.payment_status = "paid"
                reservation.status = "paid"
                reservation.paid_at = timezone.now()
                reservation.generate_pickup_code()
                reservation.save(update_fields=[
                    "payment_status", "status", "paid_at", "pickup_code"
                ])

                return Response({
                    "detail": "Free charity reservation confirmed.",
                    "pickup_code": reservation.pickup_code,
                })

            amount_decimal = (
                listing.discounted_price * reservation.quantity
            ).quantize(Decimal("1"), rounding=ROUND_HALF_UP)

            if amount_decimal < 1:
                return Response({"detail": "Invalid payment amount."}, status=400)

            amount = int(amount_decimal)

            reservation.mpesa_phone = phone
            reservation.save(update_fields=["mpesa_phone"])

        try:
            result = initiate_stk_push(
                phone=phone,
                amount=amount,
                reservation_id=reservation.id,
            )
        except Exception:
            logger.exception("STK Push failed")
            return Response(
                {"detail": "Could not initiate M-Pesa payment. Try again."},
                status=502,
            )

        checkout_id = result.get("CheckoutRequestID")

        if not checkout_id:
            return Response({
                "detail": result.get(
                    "errorMessage",
                    result.get("ResponseDescription", "STK Push failed."),
                )
            }, status=502)

        Reservation.objects.filter(pk=reservation.id).update(
            mpesa_checkout_request_id=checkout_id
        )

        return Response({
            "detail": "STK Push sent. Check your phone and enter your PIN.",
            "checkout_request_id": checkout_id,
        })


class PaymentStatusView(APIView):
    """
    The website calls this every few seconds after the PIN prompt is sent.
    It asks Safaricom directly whether the buyer paid, so it works on
    localhost without any callback.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, reservation_id):
        reservation = Reservation.objects.filter(
            id=reservation_id,
            reserved_by=request.user,
        ).first()

        if not reservation:
            return Response({"detail": "Reservation not found."}, status=404)

        def reply(detail=""):
            return Response({
                "status": reservation.status,
                "payment_status": reservation.payment_status,
                "pickup_code": reservation.pickup_code,
                "detail": detail,
            })

        if reservation.payment_status == "paid":
            return reply("Payment confirmed.")

        if reservation.status == "cancelled" or reservation.payment_status == "failed":
            return reply("Payment was not completed. Please reserve again.")

        if not reservation.mpesa_checkout_request_id:
            return reply("Waiting for payment to start.")

        try:
            result = query_stk_status(reservation.mpesa_checkout_request_id)
        except Exception:
            logger.exception("STK status query failed")
            return reply("Still waiting for M-Pesa.")

        result_code = str(result.get("ResultCode", "")).strip()

        if result_code == "":
            return reply("Still waiting for M-Pesa.")

        now = timezone.now()

        with transaction.atomic():
            reservation = Reservation.objects.select_for_update().get(pk=reservation.pk)

            # Another request may have finished it already.
            if reservation.payment_status == "paid" or reservation.status != "pending_payment":
                return reply()

            if result_code == "0":
                reservation.payment_status = "paid"
                reservation.status = "paid"
                reservation.paid_at = now
                reservation.generate_pickup_code()
                reservation.save(update_fields=[
                    "payment_status", "status", "paid_at", "pickup_code"
                ])
                return reply("Payment confirmed.")

            # Any other code = cancelled, timed out, low balance, wrong PIN, etc.
            return_food_to_listing(reservation, now)
            reservation.status = "cancelled"
            reservation.payment_status = "failed"
            reservation.save(update_fields=["status", "payment_status"])

        return reply(result.get("ResultDesc") or "Payment was not completed.")


@method_decorator(csrf_exempt, name="dispatch")
class MpesaCallbackView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        callback = request.data.get("Body", {}).get("stkCallback", {})
        checkout_id = callback.get("CheckoutRequestID")
        result_code = callback.get("ResultCode")

        if not checkout_id:
            return Response({"Result": "Invalid callback"})

        with transaction.atomic():
            reservation = Reservation.objects.select_for_update().filter(
                mpesa_checkout_request_id=checkout_id
            ).first()

            if not reservation:
                logger.warning("Unknown checkout ID callback")
                return Response({"Result": "Accepted"})

            if reservation.payment_status == "paid":
                return Response({"Result": "Accepted"})

            if result_code == 0:
                metadata = callback.get("CallbackMetadata", {}).get("Item", [])

                receipt = next(
                    (
                        item.get("Value")
                        for item in metadata
                        if item.get("Name") == "MpesaReceiptNumber"
                    ),
                    "",
                )

                if reservation.status != "pending_payment":
                    logger.error(
                        "Late payment for reservation %s needs reconciliation",
                        reservation.id,
                    )
                    return Response({"Result": "Accepted"})

                reservation.payment_status = "paid"
                reservation.status = "paid"
                reservation.paid_at = timezone.now()
                reservation.mpesa_receipt_number = str(receipt)
                reservation.generate_pickup_code()

                reservation.save(update_fields=[
                    "payment_status",
                    "status",
                    "paid_at",
                    "mpesa_receipt_number",
                    "pickup_code",
                ])

            else:
                logger.info(
                    "Payment failed for reservation %s",
                    reservation.id,
                )

        return Response({"Result": "Accepted"})


class ConfirmPickupView(APIView):
    permission_classes = [IsBusiness]

    def post(self, request):
        code = str(request.data.get("code", "")).strip()

        if len(code) != 6 or not code.isdigit():
            return Response({"detail": "Enter a valid six-digit pickup code."}, status=400)

        try:
            profile = request.user.businessprofile
        except Exception:
            return Response({"detail": "No business profile."}, status=400)

        with transaction.atomic():
            reservation = Reservation.objects.select_for_update().filter(
                pickup_code=code,
                listing__business=profile,
            ).first()

            if not reservation:
                return Response({"detail": "Invalid pickup code."}, status=404)

            if reservation.payment_status != "paid":
                return Response({"detail": "Reservation has not been paid."}, status=400)

            if reservation.status != "paid":
                return Response({"detail": "Reservation is not eligible for pickup."}, status=400)

            reservation.status = "awaiting_confirmation"
            reservation.pickup_processed_at = timezone.now()
            reservation.save(update_fields=["status", "pickup_processed_at"])

        return Response({
            "detail": "Pickup verified. Buyer must confirm collection.",
            "reservation_id": reservation.id,
            "status": "awaiting_confirmation",
        })


class BuyerConfirmCollectionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, reservation_id):
        with transaction.atomic():
            reservation = Reservation.objects.select_for_update().filter(
                id=reservation_id,
                reserved_by=request.user,
            ).first()

            if not reservation:
                return Response({"detail": "Reservation not found."}, status=404)

            if reservation.status != "awaiting_confirmation":
                return Response(
                    {"detail": "Reservation is not awaiting buyer confirmation."},
                    status=400,
                )

            reservation.status = "collected"
            reservation.collected_at = timezone.now()
            reservation.save(update_fields=["status", "collected_at"])

        return Response({"detail": "Pickup confirmed successfully."})


class BusinessDashboardView(APIView):
    permission_classes = [IsBusiness]

    def get(self, request):
        release_overdue()

        try:
            profile = request.user.businessprofile
        except Exception:
            return Response({"detail": "No business profile."}, status=400)

        listings = FoodListing.objects.filter(
            business=profile
        ).order_by("-created_at")

        reservations = Reservation.objects.filter(
            listing__business=profile
        ).select_related(
            "listing", "reserved_by"
        ).order_by("-created_at")

        meals = reservations.filter(status="collected").aggregate(
            total=Sum("quantity")
        )["total"] or 0

        revenue = reservations.filter(payment_status="paid").aggregate(
            total=Sum(
                ExpressionWrapper(
                    F("quantity") * F("listing__discounted_price"),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                )
            )
        )["total"] or 0

        return Response({
            "business_name": profile.name,
            "meals_saved": meals,
            "revenue": float(revenue),
            "live_listings": sum(1 for listing in listings if listing.is_active()),
            "waiting_pickup": reservations.filter(status="paid").count(),
            "no_shows": reservations.filter(status="no_show").count(),

            "listings": [{
                "id": listing.id,
                "title": listing.title,
                "quantity": listing.quantity,
                "status": listing.status,
                "live": listing.is_active(),
                "expires_at": listing.expires_at,
            } for listing in listings],

            "reservations": [{
                "id": reservation.id,
                "title": reservation.listing.title,
                "buyer": reservation.reserved_by.username,
                "quantity": reservation.quantity,
                "status": reservation.status,
                "payment_status": reservation.payment_status,
                "created_at": reservation.created_at,
            } for reservation in reservations],
        })
from django.db import models
from django.conf import settings
from listings.models import FoodListing
import secrets


def make_code():
    return str(secrets.randbelow(900000) + 100000)


class Reservation(models.Model):

    STATUS = [
        ("pending_payment", "Pending Payment"),
        ("paid", "Paid"),
        ("awaiting_confirmation", "Awaiting Buyer Confirmation"),
        ("collected", "Collected"),
        ("cancelled", "Cancelled"),
        ("no_show", "No Show"),
    ]

    PAYMENT_STATUS = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
    ]

    listing = models.ForeignKey(
        FoodListing,
        on_delete=models.CASCADE,
        related_name="reservations"
    )

    reserved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reservations"
    )

    quantity = models.PositiveIntegerField(default=1)

    # Code is assigned only after successful payment.
    pickup_code = models.CharField(
        max_length=6,
        unique=True,
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=30,
        choices=STATUS,
        default="pending_payment"
    )

    payment_status = models.CharField(
        max_length=10,
        choices=PAYMENT_STATUS,
        default="pending"
    )

    mpesa_phone = models.CharField(max_length=20, blank=True)

    mpesa_checkout_request_id = models.CharField(
        max_length=100,
        blank=True
    )

    mpesa_receipt_number = models.CharField(
        max_length=50,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    # How long the food is held while the buyer pays with M-Pesa.
    payment_expires_at = models.DateTimeField(null=True, blank=True)

    paid_at = models.DateTimeField(null=True, blank=True)
    pickup_processed_at = models.DateTimeField(null=True, blank=True)
    collected_at = models.DateTimeField(null=True, blank=True)

    def generate_pickup_code(self):
        while True:
            code = make_code()

            if not Reservation.objects.filter(
                pickup_code=code
            ).exists():
                self.pickup_code = code
                return code

    def __str__(self):
        return f"{self.listing.title} - {self.reserved_by.username}"
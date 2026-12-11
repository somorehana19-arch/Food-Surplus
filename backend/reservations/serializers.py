from decimal import Decimal

from rest_framework import serializers
from .models import Reservation


class ReservationSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="listing.title", read_only=True)
    business_name = serializers.CharField(source="listing.business.name", read_only=True)
    pickup_end = serializers.DateTimeField(source="listing.pickup_end", read_only=True)
    amount = serializers.SerializerMethodField()

    class Meta:
        model = Reservation
        fields = [
            "id",
            "title",
            "business_name",
            "pickup_end",
            "quantity",
            "amount",
            "pickup_code",
            "status",
            "payment_status",
            "mpesa_phone",
            "mpesa_receipt_number",
            "created_at",
            "paid_at",
            "collected_at",
        ]

    def get_amount(self, obj):
        price = obj.listing.discounted_price or Decimal("0")
        return str(price * obj.quantity)
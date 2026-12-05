from rest_framework import serializers
from .models import Reservation


class ReservationSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source='listing.title', read_only=True)
    business_name = serializers.CharField(source='listing.business.name', read_only=True)
    pickup_end = serializers.DateTimeField(source='listing.pickup_end', read_only=True)

    class Meta:
        model = Reservation
        fields = ['id', 'title', 'business_name', 'pickup_end',
                  'quantity', 'pickup_code', 'status', 'created_at']
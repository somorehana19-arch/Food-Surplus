from rest_framework import serializers
from .models import FoodListing


class FoodListingSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(source='business.name', read_only=True)
    lat = serializers.FloatField(source='business.lat', read_only=True)
    lng = serializers.FloatField(source='business.lng', read_only=True)

    class Meta:
        model = FoodListing
        fields = ['id', 'business_name', 'lat', 'lng', 'title', 'category',
                  'quantity', 'original_price', 'discounted_price',
                  'is_free_for_charity', 'pickup_start', 'pickup_end',
                  'expires_at', 'status']
        read_only_fields = ['status']
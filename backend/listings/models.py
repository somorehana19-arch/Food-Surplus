from django.db import models
from django.db import models
from django.conf import settings
from django.utils import timezone


class BusinessProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=150)
    address = models.CharField(max_length=255)
    lat = models.FloatField()
    lng = models.FloatField()

    def __str__(self):
        return self.name


class FoodListing(models.Model):
    STATUS = [('available', 'Available'), ('reserved', 'Reserved'),
              ('collected', 'Collected'), ('expired', 'Expired')]

    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE,
                                 related_name='listings')
    title = models.CharField(max_length=150)
    category = models.CharField(max_length=50)
    quantity = models.PositiveIntegerField()
    original_price = models.DecimalField(max_digits=8, decimal_places=2)
    discounted_price = models.DecimalField(max_digits=8, decimal_places=2)
    is_free_for_charity = models.BooleanField(default=False)
    pickup_start = models.DateTimeField()
    pickup_end = models.DateTimeField()
    expires_at = models.DateTimeField()
    status = models.CharField(max_length=10, choices=STATUS, default='available')
    created_at = models.DateTimeField(auto_now_add=True)

    def is_active(self):
        return self.status == 'available' and self.expires_at > timezone.now()

    def __str__(self):
        return f"{self.title} ({self.business.name})"
    
class CharityProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    org_name = models.CharField(max_length=150)
    is_verified = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.org_name} ({'verified' if self.is_verified else 'pending'})"

# Create your models here.

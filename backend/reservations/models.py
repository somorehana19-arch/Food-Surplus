from django.db import models
import random
from django.conf import settings
from django.db import models
from listings.models import FoodListing


def make_code():
    return str(random.randint(100000, 999999))


class Reservation(models.Model):
    STATUS = [('active', 'Active'), ('collected', 'Collected'),
              ('cancelled', 'Cancelled'), ('no_show', 'No show')]

    listing = models.ForeignKey(FoodListing, on_delete=models.CASCADE,
                                related_name='reservations')
    reserved_by = models.ForeignKey(settings.AUTH_USER_MODEL,
                                    on_delete=models.CASCADE,
                                    related_name='reservations')
    quantity = models.PositiveIntegerField(default=1)
    pickup_code = models.CharField(max_length=6, default=make_code)
    status = models.CharField(max_length=10, choices=STATUS, default='active')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.listing.title} - {self.reserved_by.username}"

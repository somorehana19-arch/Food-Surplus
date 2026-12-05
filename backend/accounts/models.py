from django.db import models
from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    ROLES = [('business', 'Business'), ('charity', 'Charity'),
             ('buyer', 'Buyer'), ('admin', 'Admin')]
    role = models.CharField(max_length=10, choices=ROLES, default='buyer')
    phone = models.CharField(max_length=20, blank=True)
 
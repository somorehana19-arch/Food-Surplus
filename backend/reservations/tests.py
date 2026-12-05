from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APITestCase

from listings.models import BusinessProfile, CharityProfile, FoodListing
from .models import Reservation

User = get_user_model()


class FoodSurplusRulesTests(APITestCase):
    def setUp(self):
        now = timezone.now()
        self.biz_user = User.objects.create_user('bakery', password='test1234', role='business')
        self.profile = BusinessProfile.objects.create(
            user=self.biz_user, name='Test Bakery', address='Main St', lat=-1.29, lng=36.82)

        self.buyer = User.objects.create_user('buyer', password='test1234', role='buyer')
        self.buyer2 = User.objects.create_user('buyer2', password='test1234', role='buyer')

        self.listing = FoodListing.objects.create(
            business=self.profile, title='Bread', category='Bakery', quantity=2,
            original_price=20, discounted_price=10,
            pickup_start=now, pickup_end=now + timedelta(hours=5),
            expires_at=now + timedelta(hours=5))

    def reserve(self, user, qty=1, listing=None):
        self.client.force_authenticate(user=user)
        return self.client.post('/api/reservations/', {
            'listing': (listing or self.listing).id, 'quantity': qty})

    # 1. Stock rules
    def test_cannot_reserve_more_than_available(self):
        res = self.reserve(self.buyer, qty=3)
        self.assertEqual(res.status_code, 400)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.quantity, 2)

    def test_reserving_reduces_stock(self):
        res = self.reserve(self.buyer, qty=1)
        self.assertEqual(res.status_code, 201)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.quantity, 1)

    def test_last_item_cannot_be_taken_twice(self):
        self.assertEqual(self.reserve(self.buyer, qty=2).status_code, 201)
        self.assertEqual(self.reserve(self.buyer2, qty=1).status_code, 400)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.status, 'reserved')

    def test_expired_listing_cannot_be_reserved(self):
        self.listing.expires_at = timezone.now() - timedelta(minutes=1)
        self.listing.save()
        self.assertEqual(self.reserve(self.buyer).status_code, 400)

    # 2. Pickup code rules
    def test_pickup_code_cannot_be_used_twice(self):
        code = self.reserve(self.buyer).data['pickup_code']
        self.client.force_authenticate(user=self.biz_user)
        first = self.client.post('/api/reservations/confirm/', {'code': code})
        second = self.client.post('/api/reservations/confirm/', {'code': code})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 404)
        self.assertEqual(Reservation.objects.get(pickup_code=code).status, 'collected')

    def test_other_business_cannot_confirm_code(self):
        code = self.reserve(self.buyer).data['pickup_code']
        other = User.objects.create_user('other', password='test1234', role='business')
        BusinessProfile.objects.create(user=other, name='Other', address='x', lat=0, lng=0)
        self.client.force_authenticate(user=other)
        res = self.client.post('/api/reservations/confirm/', {'code': code})
        self.assertEqual(res.status_code, 404)

    # 3. Role rules
    def test_buyer_cannot_post_listing(self):
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post('/api/listings/create/', {'title': 'Hack'})
        self.assertEqual(res.status_code, 403)

    def test_business_cannot_reserve(self):
        self.assertEqual(self.reserve(self.biz_user).status_code, 403)

    def test_cannot_register_as_admin(self):
        self.client.force_authenticate(user=None)
        res = self.client.post('/api/auth/register/', {
            'username': 'sneaky', 'password': 'test1234', 'role': 'admin'})
        self.assertEqual(res.status_code, 400)

    # 4. Charity head start
    def test_free_listing_hidden_until_charity_verified(self):
        now = timezone.now()
        FoodListing.objects.create(
            business=self.profile, title='Free Soup', category='Meals', quantity=5,
            original_price=10, discounted_price=0, is_free_for_charity=True,
            pickup_start=now, pickup_end=now + timedelta(hours=5),
            expires_at=now + timedelta(hours=5))

        charity = User.objects.create_user('charity', password='test1234', role='charity')
        profile = CharityProfile.objects.create(user=charity, org_name='Hope', is_verified=False)

        def titles(user):
            self.client.force_authenticate(user=user)
            return [l['title'] for l in self.client.get('/api/listings/').data]

        self.assertNotIn('Free Soup', titles(self.buyer))
        self.assertNotIn('Free Soup', titles(charity))

        profile.is_verified = True
        profile.save()
        self.assertIn('Free Soup', titles(charity))
        self.assertNotIn('Free Soup', titles(self.buyer))
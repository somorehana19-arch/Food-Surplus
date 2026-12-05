from django.urls import path
from .views import ListingListView, ListingCreateView

urlpatterns = [
    path('', ListingListView.as_view(), name='listing-list'),
    path('create/', ListingCreateView.as_view(), name='listing-create'),

]
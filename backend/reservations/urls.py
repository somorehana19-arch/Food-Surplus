from django.urls import path
from .views import (
    ReserveView, MyReservationsView, ConfirmPickupView, BusinessDashboardView,
)

urlpatterns = [
    path('', ReserveView.as_view()),
    path('mine/', MyReservationsView.as_view()),
    path('confirm/', ConfirmPickupView.as_view()),
    path('business/', BusinessDashboardView.as_view()),
]
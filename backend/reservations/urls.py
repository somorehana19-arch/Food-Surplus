from django.urls import path

from .views import (
    ReserveView,
    MyReservationsView,
    ConfirmPickupView,
    BusinessDashboardView,
    BuyerConfirmCollectionView,
    InitiatePaymentView,
    PaymentStatusView,
    MpesaCallbackView,
)

urlpatterns = [
    path("", ReserveView.as_view()),
    path("mine/", MyReservationsView.as_view()),
    path("confirm/", ConfirmPickupView.as_view()),
    path("business/", BusinessDashboardView.as_view()),

    path(
        "pay/<int:reservation_id>/",
        InitiatePaymentView.as_view(),
        name="initiate-payment",
    ),

    path(
        "pay/status/<int:reservation_id>/",
        PaymentStatusView.as_view(),
        name="payment-status",
    ),

    path(
        "mpesa/callback/",
        MpesaCallbackView.as_view(),
        name="mpesa-callback",
    ),

    path(
        "buyer/confirm/<int:reservation_id>/",
        BuyerConfirmCollectionView.as_view(),
        name="buyer-confirm-collection",
    ),
]
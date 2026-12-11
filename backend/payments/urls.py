
from django.urls import path

from .views import (
    PaymentListView,
    InitiatePaymentView,
    MpesaCallbackView,
)

urlpatterns = [
    path(
        '',
        PaymentListView.as_view(),
        name='payment-list'
    ),

    path(
        'initiate/',
        InitiatePaymentView.as_view(),
        name='payment-initiate'
    ),

    path(
        'callback/',
        MpesaCallbackView.as_view(),
        name='mpesa-callback'
    ),
]


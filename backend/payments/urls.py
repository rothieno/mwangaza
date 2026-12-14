
from django.urls import path

from .views import (
    PaymentListView,
    InitiatePaymentView,
    MpesaCallbackView,
    PaymentDetailView,
    PaymentRecipientsView,
    AdminPaymentListView,
    AdminPaymentReviewView,
)

urlpatterns = [
    path('', PaymentListView.as_view(), name='payment-list'),

    path(
        'recipients/',
        PaymentRecipientsView.as_view(),
        name='payment-recipients',
    ),

    path(
        'initiate/',
        InitiatePaymentView.as_view(),
        name='payment-initiate',
    ),

    path(
        'callback/',
        MpesaCallbackView.as_view(),
        name='mpesa-callback',
    ),

    path(
        'admin/',
        AdminPaymentListView.as_view(),
        name='admin-payment-list',
    ),

    path(
        'admin/<int:pk>/review/',
        AdminPaymentReviewView.as_view(),
        name='admin-payment-review',
    ),

    path(
        '<int:pk>/',
        PaymentDetailView.as_view(),
        name='payment-detail',
    ),
]

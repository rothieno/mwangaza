from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from organizations.models import Organization, OrganizationMembership
from payments.models import Payment


DEMO_EMAIL = "testuser@mwangaza.com"


class PaymentAuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
        )
        self.organization = Organization.objects.create(
            name="Demo organization",
            organization_type="company",
            email="org@example.com",
            verification_status="approved",
        )
        OrganizationMembership.objects.create(
            organization=self.organization,
            user=self.user,
            role="owner",
            status="active",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    @patch("payments.views.initiate_stk_push", return_value={"ResponseCode": "0"})
    def test_payment_uses_demo_user_without_jwt(self, initiate_stk_push):
        response = self.client.post(
            "/api/payments/initiate/",
            {
                "organization": self.organization.pk,
                "purpose": "Platform support",
                "amount": "100",
                "phone_number": "0712345678",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        payment = Payment.objects.get(pk=response.data["payment"]["id"])
        self.assertEqual(payment.user, self.user)
        initiate_stk_push.assert_called_once_with(payment)

    @patch("payments.views.initiate_stk_push", return_value={"ResponseCode": "0"})
    def test_client_cannot_set_payment_status_or_callback_fields(self, initiate_stk_push):
        response = self.client.post(
            "/api/payments/initiate/",
            {
                "organization": self.organization.pk,
                "purpose": "Platform support",
                "amount": "100",
                "phone_number": "0712345678",
                "status": "completed",
                "mpesa_receipt_number": "FAKE123",
                "result_code": "0",
                "callback_data": {"forged": True},
                "user": 999999,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        payment = Payment.objects.get(pk=response.data["payment"]["id"])
        self.assertEqual(payment.user, self.user)
        self.assertEqual(payment.status, "pending")
        self.assertIsNone(payment.mpesa_receipt_number)
        self.assertIsNone(payment.result_code)
        self.assertIsNone(payment.callback_data)

    def test_mpesa_callback_remains_public(self):
        response = self.client.post(
            "/api/payments/callback/",
            {
                "Body": {
                    "stkCallback": {
                        "CheckoutRequestID": "unknown-checkout-id",
                        "ResultCode": 0,
                        "ResultDesc": "Success",
                    }
                }
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

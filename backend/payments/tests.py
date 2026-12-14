
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from organizations.models import Organization, OrganizationMembership
from opportunities.models import Opportunity
from payments.models import Payment


DEMO_EMAIL = "testuser@mwangaza.com"


class PaymentAuthenticationTests(TestCase):
    def setUp(self):
        User = get_user_model()

        self.user = User.objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
            role="individual",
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

        Opportunity.objects.create(
            title="Community Scholarship",
            description="Scholarship supporting young people.",
            category="scholarship",
            organization=self.organization,
            status="approved",
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def _payment_payload(self):
        return {
            "recipient_type": "organization",
            "organization": self.organization.pk,
            "purpose": "Scholarship support",
            "amount": "100",
            "phone_number": "0712345678",
        }

    @patch(
        "payments.views.initiate_stk_push",
        return_value={"ResponseCode": "0"},
    )
    def test_individual_publisher_can_initiate_payment(
        self, initiate_stk_push
    ):
        response = self.client.post(
            "/api/payments/initiate/",
            self._payment_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

        payment = Payment.objects.get(
            pk=response.data["payment"]["id"]
        )

        self.assertEqual(payment.user, self.user)
        self.assertEqual(payment.status, "pending")
        initiate_stk_push.assert_called_once_with(payment)

    @patch(
        "payments.views.initiate_stk_push",
        return_value={"ResponseCode": "0"},
    )
    def test_client_cannot_set_payment_status_or_callback_fields(
        self, initiate_stk_push
    ):
        payload = self._payment_payload()
        payload.update({
            "status": "completed",
            "mpesa_receipt_number": "FAKE123",
            "result_code": "0",
            "callback_data": {"forged": True},
            "user": 999999,
        })

        response = self.client.post(
            "/api/payments/initiate/",
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

        payment = Payment.objects.get(
            pk=response.data["payment"]["id"]
        )

        self.assertEqual(payment.user, self.user)
        self.assertEqual(payment.status, "pending")
        self.assertIsNone(payment.mpesa_receipt_number)
        self.assertIsNone(payment.result_code)
        self.assertIsNone(payment.callback_data)

    def test_youth_cannot_initiate_payments(self):
        youth = get_user_model().objects.create_user(
            email="youth@example.com",
            password="test-password",
            role="youth",
        )

        client = APIClient()
        client.force_authenticate(user=youth)

        response = client.post(
            "/api/payments/initiate/",
            self._payment_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(Payment.objects.count(), 0)

    def test_youth_cannot_access_payment_recipients(self):
        youth = get_user_model().objects.create_user(
            email="youth@example.com",
            password="test-password",
            role="youth",
        )

        client = APIClient()
        client.force_authenticate(user=youth)

        response = client.get("/api/payments/recipients/")

        self.assertEqual(response.status_code, 403)

    def _create_pending_payment(self):
        return Payment.objects.create(
            user=self.user,
            organization=self.organization,
            purpose="Scholarship support",
            amount="100.00",
            phone_number="254712345678",
            checkout_request_id="checkout-test-123",
            merchant_request_id="merchant-test-123",
        )

    def _callback(
        self,
        amount=100,
        phone=254712345678,
        merchant_id="merchant-test-123",
    ):
        return {
            "Body": {
                "stkCallback": {
                    "MerchantRequestID": merchant_id,
                    "CheckoutRequestID": "checkout-test-123",
                    "ResultCode": 0,
                    "ResultDesc": (
                        "The service request is processed successfully."
                    ),
                    "CallbackMetadata": {
                        "Item": [
                            {"Name": "Amount", "Value": amount},
                            {
                                "Name": "MpesaReceiptNumber",
                                "Value": "TESTRECEIPT123",
                            },
                            {
                                "Name": "TransactionDate",
                                "Value": 20261212120000,
                            },
                            {"Name": "PhoneNumber", "Value": phone},
                        ]
                    },
                }
            }
        }

    def test_mpesa_callback_remains_public(self):
        response = APIClient().post(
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

    def test_successful_callback_must_match_payment_details(self):
        payment = self._create_pending_payment()

        response = APIClient().post(
            "/api/payments/callback/",
            self._callback(),
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

        payment.refresh_from_db()

        self.assertEqual(payment.status, "completed")
        self.assertEqual(
            payment.mpesa_receipt_number,
            "TESTRECEIPT123",
        )

    def test_callback_with_wrong_amount_does_not_complete_payment(self):
        payment = self._create_pending_payment()

        response = APIClient().post(
            "/api/payments/callback/",
            self._callback(amount=10),
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

        payment.refresh_from_db()

        self.assertEqual(payment.status, "pending")
        self.assertIsNone(payment.mpesa_receipt_number)

    def test_callback_with_wrong_phone_does_not_complete_payment(self):
        payment = self._create_pending_payment()

        response = APIClient().post(
            "/api/payments/callback/",
            self._callback(phone=254700000000),
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

        payment.refresh_from_db()

        self.assertEqual(payment.status, "pending")
        self.assertIsNone(payment.mpesa_receipt_number)

    def test_callback_with_wrong_merchant_request_does_not_complete_payment(
        self,
    ):
        payment = self._create_pending_payment()

        response = APIClient().post(
            "/api/payments/callback/",
            self._callback(merchant_id="unexpected-merchant-id"),
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)

        payment.refresh_from_db()

        self.assertEqual(payment.status, "pending")
        self.assertIsNone(payment.mpesa_receipt_number)

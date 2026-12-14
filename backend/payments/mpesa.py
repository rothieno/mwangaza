
import base64
import requests

from requests.auth import HTTPBasicAuth
from django.conf import settings
from django.utils import timezone


class MpesaC2bCredential:

    consumer_key = settings.MPESA_CONSUMER_KEY
    consumer_secret = settings.MPESA_CONSUMER_SECRET

    api_url = (
        "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
        if settings.MPESA_ENVIRONMENT == "sandbox"
        else "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
    )


class MpesaAccessToken:

    @staticmethod
    def get_access_token():

        response = requests.get(
            MpesaC2bCredential.api_url,
            auth=HTTPBasicAuth(
                MpesaC2bCredential.consumer_key,
                MpesaC2bCredential.consumer_secret
            ),
            timeout=30
        )

        response.raise_for_status()

        return response.json()['access_token']


class LipanaMpesaPassword:

    business_short_code = settings.MPESA_SHORTCODE
    passkey = settings.MPESA_PASSKEY

    @staticmethod
    def generate_password():

        timestamp = timezone.localtime().strftime('%Y%m%d%H%M%S')

        data_to_encode = (
            f"{LipanaMpesaPassword.business_short_code}"
            f"{LipanaMpesaPassword.passkey}"
            f"{timestamp}"
        )

        password = base64.b64encode(
            data_to_encode.encode('utf-8')
        ).decode('utf-8')

        return timestamp, password


class MpesaSTKPush:

    def __init__(self, payment):

        self.payment = payment

        self.timestamp, self.password = (
            LipanaMpesaPassword.generate_password()
        )

        self.access_token = MpesaAccessToken.get_access_token()

    def initiate_stk_push(self):

        shortcode = settings.MPESA_SHORTCODE

        headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json',
        }

        payload = {
            'BusinessShortCode': shortcode,
            'Password': self.password,
            'Timestamp': self.timestamp,
            'TransactionType': 'CustomerPayBillOnline',
            'Amount': int(self.payment.amount),
            'PartyA': self.payment.phone_number,
            'PartyB': shortcode,
            'PhoneNumber': self.payment.phone_number,
            'CallBackURL': settings.MPESA_CALLBACK_URL,
            'AccountReference': f'MWANGAZA-{self.payment.id}',
            'TransactionDesc': (
    'Mwangaza Platform Payment'
    if self.payment.recipient_type == 'platform'
    else 'Mwangaza Organization Payment'
),
        }

        base_url = (
            'https://sandbox.safaricom.co.ke'
            if settings.MPESA_ENVIRONMENT == 'sandbox'
            else 'https://api.safaricom.co.ke'
        )
        response = requests.post(
            f'{base_url}/mpesa/stkpush/v1/processrequest',
            json=payload,
            headers=headers,
            timeout=30
        )

        response.raise_for_status()

        result = response.json()

        if result.get('ResponseCode') == '0':

            self.payment.checkout_request_id = (
                result.get('CheckoutRequestID')
            )

            self.payment.merchant_request_id = (
                result.get('MerchantRequestID')
            )

            self.payment.save(
                update_fields=[
                    'checkout_request_id',
                    'merchant_request_id',
                    'updated_at',
                ]
            )

        return result


def initiate_stk_push(payment):

    stk = MpesaSTKPush(payment)

    return stk.initiate_stk_push()

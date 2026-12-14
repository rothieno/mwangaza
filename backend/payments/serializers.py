
from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    recipient_name = serializers.SerializerMethodField()

    def get_recipient_name(self, obj):
        if obj.recipient_type == 'platform':
            return 'Mwangaza Platform'

        return obj.organization.name if obj.organization else 'Unknown recipient'
    class Meta:
        model = Payment

        fields = [
            'id',
            'user',
            'recipient_type',
            'organization',
            'purpose',
            'amount',
            'phone_number',
            'checkout_request_id',
            'merchant_request_id',
            'mpesa_receipt_number',
            'result_code',
            'result_description',
            'callback_data',
            'status',
            'review_status',
            'reviewed_by',
            'reviewed_at',
            'review_notes',
            'created_at',
            'updated_at',
            'recipient_name',

        ]

        read_only_fields = [
            'id',
            'user',
            'checkout_request_id',
            'merchant_request_id',
            'mpesa_receipt_number',
            'result_code',
            'result_description',
            'callback_data',
            'status',
            'review_status',
            'reviewed_by',
            'reviewed_at',
            'review_notes',
            'created_at',
            'updated_at',
        ]

    def validate_purpose(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError(
                "A payment purpose is required."
            )
        return value.strip()

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Payment amount must be greater than zero."
            )

        if value != value.to_integral_value():
            raise serializers.ValidationError(
                "M-Pesa payments must use whole Kenya Shillings."
            )

        return value

    def validate_phone_number(self, value):
        phone = (
            value.strip()
            .replace(" ", "")
            .replace("-", "")
        )

        if phone.startswith("+254"):
            phone = phone[1:]

        elif phone.startswith("0"):
            phone = "254" + phone[1:]

        elif phone.startswith(("7", "1")) and len(phone) == 9:
            phone = "254" + phone

        if (
            len(phone) != 12
            or not phone.startswith("254")
            or phone[3] not in ("7", "1")
            or not phone.isdigit()
        ):
            raise serializers.ValidationError(
                "Enter a valid Kenyan phone number."
            )

        return phone

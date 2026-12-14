
import logging

from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

from rest_framework import generics, status
from rest_framework.permissions import (
    IsAuthenticated,
    IsAdminUser,
    BasePermission,
)
from rest_framework.response import Response
from rest_framework.views import APIView

from organizations.models import (
    Organization,
    OrganizationMembership,
)
from opportunities.models import Opportunity

from .models import Payment
from .serializers import PaymentSerializer
from .mpesa import initiate_stk_push


logger = logging.getLogger(__name__)


ELIGIBLE_CATEGORIES = [
    'scholarship',
    'mentorship',
    'attachment',
    'volunteering',
]


class IsPublisher(BasePermission):
    """Only individual and organization publishers can use payments."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and not user.is_staff
            and user.role in ['individual', 'organization']
        )


class PaymentListView(generics.ListAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsPublisher]

    def get_queryset(self):
        return Payment.objects.filter(
            user=self.request.user
        ).order_by('-created_at')


class PaymentDetailView(generics.RetrieveAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsPublisher]

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user)


class PaymentRecipientsView(APIView):
    permission_classes = [IsPublisher]

    def get(self, request):
        recipients = [
            {
                'recipient_type': 'platform',
                'organization': None,
                'name': 'Mwangaza Platform',
            }
        ]

        organizations = Organization.objects.filter(
            verification_status='approved',
            opportunities__status='approved',
            opportunities__category__in=ELIGIBLE_CATEGORIES,
        ).distinct().order_by('name')

        if request.user.role == 'organization':
            authorized_ids = OrganizationMembership.objects.filter(
                user=request.user,
                status='active',
                role__in=['owner', 'editor'],
            ).values_list('organization_id', flat=True)

            organizations = organizations.filter(
                id__in=authorized_ids
            )

        for organization in organizations:
            recipients.append({
                'recipient_type': 'organization',
                'organization': organization.id,
                'name': organization.name,
            })

        return Response({'recipients': recipients})


class InitiatePaymentView(APIView):
    permission_classes = [IsPublisher]

    def post(self, request):
        serializer = PaymentSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        recipient_type = serializer.validated_data.get(
            'recipient_type'
        )
        organization = serializer.validated_data.get('organization')

        if recipient_type == 'platform':
            if organization is not None:
                return Response(
                    {
                        'error': (
                            'Platform payments cannot have '
                            'an organization recipient.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        elif recipient_type == 'organization':
            if organization is None:
                return Response(
                    {'error': 'Select an organization recipient.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            eligible = Organization.objects.filter(
                id=organization.id,
                verification_status='approved',
                opportunities__status='approved',
                opportunities__category__in=ELIGIBLE_CATEGORIES,
            ).exists()

            if not eligible:
                return Response(
                    {
                        'error': (
                            'This organization is not an eligible '
                            'payment recipient.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if request.user.role == 'organization':
                has_permission = OrganizationMembership.objects.filter(
                    user=request.user,
                    organization=organization,
                    status='active',
                    role__in=['owner', 'editor'],
                ).exists()

                if not has_permission:
                    return Response(
                        {
                            'error': (
                                'You are not authorized to pay '
                                'this organization.'
                            )
                        },
                        status=status.HTTP_403_FORBIDDEN
                    )

        else:
            return Response(
                {'error': 'Invalid payment recipient type.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment = serializer.save(
            user=request.user,
            status='pending',
        )

        try:
            mpesa_response = initiate_stk_push(payment)

            if str(mpesa_response.get('ResponseCode')) != '0':
                payment.status = 'failed'
                payment.result_code = str(
                    mpesa_response.get('ResponseCode', '')
                )
                payment.result_description = mpesa_response.get(
                    'ResponseDescription',
                    'STK Push request was rejected.',
                )
                payment.save(
                    update_fields=[
                        'status',
                        'result_code',
                        'result_description',
                        'updated_at',
                    ]
                )

            return Response({
                'message': 'STK Push request processed.',
                'payment': PaymentSerializer(payment).data,
                'mpesa_response': mpesa_response,
            }, status=status.HTTP_200_OK)

        except Exception:
            logger.exception(
                'Unable to initiate M-Pesa STK Push for payment ID %s',
                payment.id,
            )

            payment.result_description = (
                'Unable to confirm the STK Push request. '
                'Check payment status before retrying.'
            )
            payment.save(
                update_fields=['result_description', 'updated_at']
            )

            return Response({
                'message': 'Unable to confirm the STK Push request.',
                'error': 'Please check the payment status before retrying.',
            }, status=status.HTTP_502_BAD_GATEWAY)


class AdminPaymentListView(generics.ListAPIView):
    """Administrators can inspect all payment transactions."""

    serializer_class = PaymentSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        return Payment.objects.select_related(
            'user',
            'organization',
            'reviewed_by',
        ).order_by('-created_at')


class AdminPaymentReviewView(APIView):
    """Administrators can verify or flag transactions."""

    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        try:
            payment = Payment.objects.get(pk=pk)
        except Payment.DoesNotExist:
            return Response(
                {'error': 'Payment not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        review_status = request.data.get('review_status')
        review_notes = request.data.get('review_notes', '')

        if review_status not in ['verified', 'flagged']:
            return Response(
                {
                    'error': (
                        "Review status must be 'verified' or 'flagged'."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(review_notes, str):
            return Response(
                {'error': 'Review notes must be text.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment.review_status = review_status
        payment.review_notes = review_notes.strip()
        payment.reviewed_by = request.user
        payment.reviewed_at = timezone.now()

        payment.save(update_fields=[
            'review_status',
            'review_notes',
            'reviewed_by',
            'reviewed_at',
            'updated_at',
        ])

        return Response({
            'message': 'Payment review saved.',
            'payment': PaymentSerializer(payment).data,
        })



@method_decorator(csrf_exempt, name='dispatch')
class MpesaCallbackView(APIView):
    # Safaricom must be able to reach this endpoint without a user JWT.
    authentication_classes = []
    permission_classes = []

    @staticmethod
    def _normalise_phone(value):
        return ''.join(character for character in str(value) if character.isdigit())

    def post(self, request):
        callback_data = request.data

        try:
            stk_callback = callback_data['Body']['stkCallback']
            checkout_request_id = stk_callback.get('CheckoutRequestID')
            result_code = stk_callback.get('ResultCode')
            result_code_text = str(result_code)
            result_description = stk_callback.get('ResultDesc', '')

            if not checkout_request_id or result_code is None:
                return Response(
                    {'error': 'Missing checkout request or result code.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            with transaction.atomic():
                payment = Payment.objects.select_for_update().get(
                    checkout_request_id=checkout_request_id
                )

                if payment.status in [
                    'completed', 'failed', 'cancelled', 'timed_out'
                ]:
                    logger.info(
                        'Duplicate callback ignored for payment ID: %s',
                        payment.id
                    )
                    return Response(
                        {'ResultCode': 0, 'ResultDesc': 'Already processed'},
                        status=status.HTTP_200_OK
                    )

                payment.callback_data = callback_data
                payment.result_code = result_code_text
                payment.result_description = result_description

                if result_code_text == '0':
                    metadata = stk_callback.get(
                        'CallbackMetadata', {}
                    ).get('Item', [])

                    metadata_items = {
                        item.get('Name'): item.get('Value')
                        for item in metadata
                        if isinstance(item, dict)
                    }

                    receipt = metadata_items.get('MpesaReceiptNumber')
                    callback_amount = metadata_items.get('Amount')
                    callback_phone = metadata_items.get('PhoneNumber')
                    callback_merchant_id = stk_callback.get('MerchantRequestID')

                    try:
                        amount_matches = (
                            callback_amount is not None
                            and Decimal(str(callback_amount)) == payment.amount
                        )
                    except (InvalidOperation, TypeError, ValueError):
                        amount_matches = False

                    phone_matches = (
                        callback_phone is not None
                        and self._normalise_phone(callback_phone)
                        == self._normalise_phone(payment.phone_number)
                    )
                    merchant_matches = (
                        not payment.merchant_request_id
                        or callback_merchant_id == payment.merchant_request_id
                    )

                    if not receipt or not amount_matches or not phone_matches or not merchant_matches:
                        payment.result_description = (
                            'Callback details did not match the pending payment. '
                            'Payment requires reconciliation.'
                        )
                        payment.save(
                            update_fields=[
                                'callback_data',
                                'result_code',
                                'result_description',
                                'updated_at',
                            ]
                        )
                        logger.warning(
                            'M-Pesa callback details did not match payment ID %s.',
                            payment.id,
                        )
                        return Response(
                            {'ResultCode': 0, 'ResultDesc': 'Received for review'},
                            status=status.HTTP_200_OK
                        )

                    payment.mpesa_receipt_number = str(receipt)
                    payment.status = 'completed'

                elif result_code_text == '1032':
                    payment.status = 'cancelled'
                elif result_code_text in {'1037', '1001'}:
                    payment.status = 'timed_out'
                else:
                    payment.status = 'failed'

                payment.save()

            return Response(
                {'ResultCode': 0, 'ResultDesc': 'Accepted'},
                status=status.HTTP_200_OK
            )

        except Payment.DoesNotExist:
            logger.warning('Callback received for unknown checkout request.')
            return Response(
                {'ResultCode': 0, 'ResultDesc': 'Accepted'},
                status=status.HTTP_200_OK
            )

        except (KeyError, TypeError, ValueError):
            logger.exception('Invalid M-Pesa callback payload.')
            return Response(
                {'error': 'Invalid callback data'},
                status=status.HTTP_400_BAD_REQUEST
            )

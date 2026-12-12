import logging

from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.db import transaction
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from organizations.models import OrganizationMembership
from rest_framework.permissions import IsAuthenticated

from .models import Payment
from .serializers import PaymentSerializer
from .mpesa import initiate_stk_push


class PaymentListView(generics.ListAPIView):

    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(
            user=self.request.user
        ).order_by('-created_at')


class PaymentDetailView(generics.RetrieveAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user)


class InitiatePaymentView(APIView):

    permission_classes = [IsAuthenticated]

    def has_organization_permission(self, user, organization):

        if user.is_staff:
            return True

        return OrganizationMembership.objects.filter(
            user=user,
            organization=organization,
            status='active',
            role__in=['owner', 'editor']
        ).exists()

    def post(self, request):

        serializer = PaymentSerializer(data=request.data)

        if serializer.is_valid():

            organization = serializer.validated_data.get(
                'organization'
            )

            if not organization:
                return Response({
                    'error': 'An organization must be selected.'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not self.has_organization_permission(
                request.user,
                organization
            ):
                return Response({
                    'error': (
                        'You are not authorized to initiate '
                        'payments for this organization.'
                    )
                }, status=status.HTTP_403_FORBIDDEN)

            payment = serializer.save(
                user=request.user,
                status='pending'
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

            except Exception as error:

                payment.result_description = str(error)

                payment.save(
                    update_fields=[
                        'result_description',
                        'updated_at',
                    ]
                )

                return Response({
                    'message': 'Unable to confirm the STK Push request.',
                    'error': 'Please check the payment status before retrying.',
                }, status=status.HTTP_502_BAD_GATEWAY)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
    
logger = logging.getLogger(__name__)


@method_decorator(csrf_exempt, name='dispatch')
class MpesaCallbackView(APIView):

    authentication_classes = []
    permission_classes = []

    def post(self, request):

        callback_data = request.data

        try:
            stk_callback = callback_data['Body']['stkCallback']

            checkout_request_id = stk_callback.get(
                'CheckoutRequestID'
            )

            result_code = stk_callback.get('ResultCode')
            result_description = stk_callback.get(
                'ResultDesc', ''
            )

            if not checkout_request_id:
                return Response(
                    {'error': 'Missing CheckoutRequestID'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            with transaction.atomic():

                payment = Payment.objects.select_for_update().get(
                    checkout_request_id=checkout_request_id
                )

                if payment.status in ['completed', 'failed', 'cancelled', 'timed_out']:
                    logger.info(
                        'Duplicate callback ignored for payment ID: %s',
                        payment.id
                    )
                    return Response(
                        {
                            'ResultCode': 0,
                            'ResultDesc': 'Already processed'
                        },
                        status=status.HTTP_200_OK
                    )
                

                payment.callback_data = callback_data
                payment.result_code = str(result_code)
                payment.result_description = result_description

                if result_code == 0:

                    metadata = stk_callback.get(
                        'CallbackMetadata', {}
                    ).get('Item', [])

                    metadata_items = {
                        item.get('Name'): item.get('Value')
                        for item in metadata
                    }

                    receipt = metadata_items.get(
                        'MpesaReceiptNumber'
                    )

                    if not receipt:
                        payment.status = 'failed'
                        payment.result_description = (
                            'Successful result received without an M-Pesa receipt.'
                        )
                        payment.save()
                        logger.warning(
                            'Successful callback missing receipt for payment ID: %s',
                            payment.id
                        )
                        return Response(
                            {'ResultCode': 0, 'ResultDesc': 'Accepted'},
                            status=status.HTTP_200_OK
                        )

                    payment.mpesa_receipt_number = receipt
                    payment.status = 'completed'

                else:
                    result_code_text = str(result_code)
                    if result_code_text == '1032':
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

            logger.warning(
                'Callback received for unknown checkout request.'
            )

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


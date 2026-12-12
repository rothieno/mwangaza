from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAdminUser

from .models import (
    IndividualPublisherProfile,
    Organization,
    OrganizationMembership,
    PublisherVerificationDecision,
)
from notifications.services import create_notification, notify_opportunity_publishers

from .serializers import (
    IndividualPublisherProfileSerializer,
    OrganizationMembershipSerializer,
    OrganizationSerializer,
)


class OrganizationRegisterView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = OrganizationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            organization = serializer.save()
            OrganizationMembership.objects.create(
                organization=organization,
                user=request.user,
                role='owner',
                status='active',
            )
            request.user.role = 'organization'
            request.user.save(update_fields=['role'])

        return Response(
            OrganizationSerializer(organization, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class AuthorizedOrganizationListView(generics.ListAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Organization.objects.filter(
            memberships__user=self.request.user,
            memberships__status='active',
        ).distinct()


class OrganizationDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Organization.objects.filter(
            memberships__user=self.request.user,
            memberships__status='active',
        ).distinct()

    def patch(self, request, *args, **kwargs):
        organization = self.get_object()
        if not OrganizationMembership.objects.filter(
            organization=organization,
            user=request.user,
            status='active',
            role__in=['owner', 'editor'],
        ).exists():
            raise PermissionDenied(
                'Only organization owners and editors can update this profile.'
            )

        response = super().patch(request, *args, **kwargs)
        if organization.verification_status == 'rejected':
            organization.refresh_from_db()
            organization.verification_status = 'pending'
            organization.verification_feedback = ''
            organization.verified_by = None
            organization.verified_at = None
            organization.save(update_fields=[
                'verification_status',
                'verification_feedback',
                'verified_by',
                'verified_at',
            ])
        return response


class IndividualPublisherProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = IndividualPublisherProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        # Only accounts explicitly registered as individual publishers may
        # create or access an individual publisher verification profile.
        if self.request.user.role != 'individual':
            raise PermissionDenied(
                'Register as an individual publisher to access this profile.'
            )

        profile, _ = IndividualPublisherProfile.objects.get_or_create(
            user=self.request.user
        )
        return profile

    def patch(self, request, *args, **kwargs):
        profile = self.get_object()
        if profile.verification_status == 'rejected':
            profile.verification_status = 'pending'
            profile.verification_feedback = ''
            profile.verified_by = None
            profile.verified_at = None
            profile.save(update_fields=[
                'verification_status',
                'verification_feedback',
                'verified_by',
                'verified_at',
            ])
        return super().patch(request, *args, **kwargs)


class OrganizationMembershipListCreateView(generics.ListCreateAPIView):
    serializer_class = OrganizationMembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return OrganizationMembership.objects.filter(
            organization__memberships__user=self.request.user,
            organization__memberships__status='active',
            organization__memberships__role='owner',
        ).distinct()

    def perform_create(self, serializer):
        organization = serializer.validated_data['organization']
        is_owner = OrganizationMembership.objects.filter(
            organization=organization,
            user=self.request.user,
            status='active',
            role='owner',
        ).exists()
        if not is_owner:
            raise PermissionDenied('Only organization owners can add members.')
        # New members must be explicitly activated by the organization owner
        # after their membership request has been reviewed.
        serializer.save(status='pending')


class OrganizationVerificationView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        organization = Organization.objects.filter(pk=pk).first()
        if not organization:
            return Response({'detail': 'Organization not found.'}, status=404)

        new_status = request.data.get('verification_status')
        if new_status not in {'approved', 'under_review', 'rejected', 'pending'}:
            return Response(
                {'verification_status': 'Use pending, under_review, approved, or rejected.'},
                status=400,
            )
        organization.verification_status = new_status
        organization.verification_feedback = request.data.get(
            'verification_feedback',
            organization.verification_feedback,
        )
        organization.verified_by = request.user
        organization.verified_at = timezone.now()
        organization.save(update_fields=[
            'verification_status',
            'verification_feedback',
            'verified_by',
            'verified_at',
            'updated_at',
        ])
        for membership in organization.memberships.filter(
            status='active',
            role='owner',
        ).select_related('user'):
            create_notification(
                membership.user,
                "Organization verification updated",
                f'{organization.name} was {new_status}.'
                + (f" Feedback: {organization.verification_feedback}" if organization.verification_feedback else ""),
                "/dashboard/publisher",
            )
        PublisherVerificationDecision.objects.create(
            organization=organization,
            administrator=request.user,
            decision=new_status,
            feedback=organization.verification_feedback,
        )
        return Response(OrganizationSerializer(organization).data)


class OrganizationVerificationListView(generics.ListAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = Organization.objects.all()
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(verification_status=status_filter)
        return queryset.order_by('-created_at')


class IndividualPublisherVerificationListView(generics.ListAPIView):
    serializer_class = IndividualPublisherProfileSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = IndividualPublisherProfile.objects.all()
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(verification_status=status_filter)
        return queryset.order_by('-created_at')


class IndividualPublisherVerificationView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        profile = IndividualPublisherProfile.objects.filter(pk=pk).first()
        if not profile:
            return Response({'detail': 'Individual publisher not found.'}, status=404)

        new_status = request.data.get('verification_status')
        if new_status not in {'approved', 'under_review', 'rejected', 'pending'}:
            return Response(
                {'verification_status': 'Use pending, under_review, approved, or rejected.'},
                status=400,
            )
        profile.verification_status = new_status
        profile.verification_feedback = request.data.get(
            'verification_feedback',
            profile.verification_feedback,
        )
        profile.verified_by = request.user
        profile.verified_at = timezone.now()
        profile.save(update_fields=[
            'verification_status',
            'verification_feedback',
            'verified_by',
            'verified_at',
        ])
        create_notification(
            profile.user,
            "Publisher verification updated",
            f'Your publisher profile was {new_status}.'
            + (f" Feedback: {profile.verification_feedback}" if profile.verification_feedback else ""),
            "/dashboard/publisher",
        )
        PublisherVerificationDecision.objects.create(
            individual=profile,
            administrator=request.user,
            decision=new_status,
            feedback=profile.verification_feedback,
        )
        return Response(IndividualPublisherProfileSerializer(profile).data)

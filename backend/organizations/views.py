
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

from notifications.services import (
    create_notification,
    notify_opportunity_publishers,
)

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
            OrganizationSerializer(
                organization,
                context={'request': request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


class AuthorizedOrganizationListView(generics.ListAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Organization.objects.filter(
            memberships__user=self.request.user,
            memberships__status='active',
        ).distinct().order_by('name')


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
        ).select_related(
            'organization',
            'user',
        ).distinct().order_by(
            'organization__name',
            'user__email',
        )

    def perform_create(self, serializer):
        organization = serializer.validated_data['organization']

        is_owner = OrganizationMembership.objects.filter(
            organization=organization,
            user=self.request.user,
            status='active',
            role='owner',
        ).exists()

        if not is_owner:
            raise PermissionDenied(
                'Only active organization owners can invite members.'
            )

        membership = serializer.save(status='pending')

        create_notification(
            membership.user,
            'Organization invitation received',
            (
                f'You have been invited to join {organization.name}. '
                'The organization owner must activate your membership '
                'before you can publish.'
            ),
            '/dashboard/organization',
        )


class OrganizationMembershipDetailView(
    generics.RetrieveUpdateDestroyAPIView
):
    serializer_class = OrganizationMembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    http_method_names = [
        'get',
        'patch',
        'delete',
        'head',
        'options',
    ]

    def get_queryset(self):
        return OrganizationMembership.objects.filter(
            organization__memberships__user=self.request.user,
            organization__memberships__status='active',
            organization__memberships__role='owner',
        ).select_related(
            'organization',
            'user',
        ).distinct()

    def update(self, request, *args, **kwargs):
        membership = self.get_object()

        if membership.role == 'owner':
            raise PermissionDenied(
                'The organization owner membership cannot be changed here.'
            )

        return super().update(request, *args, **kwargs)

    def perform_update(self, serializer):
        membership = self.get_object()
        previous_status = membership.status

        if {'organization', 'user'}.intersection(
            serializer.validated_data
        ):
            raise PermissionDenied(
                'A membership cannot be transferred to another '
                'organization or account.'
            )

        if membership.role == 'owner':
            raise PermissionDenied(
                'The organization owner membership cannot be changed here.'
            )

        requested_status = serializer.validated_data.get(
            'status',
            membership.status,
        )

        requested_role = serializer.validated_data.get(
            'role',
            membership.role,
        )

        if requested_status not in {'active', 'suspended'} and not (
            requested_status == 'pending'
            and membership.status == 'pending'
        ):
            raise PermissionDenied(
                'Memberships can only be activated or suspended here.'
            )

        if requested_role not in {'editor', 'publisher'}:
            raise PermissionDenied(
                'Only editor and publisher roles can be assigned.'
            )

        updated = serializer.save()

        if updated.status != previous_status:
            title = (
                'Organization membership activated'
                if updated.status == 'active'
                else 'Organization membership suspended'
            )

            detail = (
                f'Your membership in {updated.organization.name} '
                'is now active.'
                if updated.status == 'active'
                else (
                    f'Your membership in {updated.organization.name} '
                    'has been suspended. Contact the organization '
                    'owner if you believe this is a mistake.'
                )
            )

            create_notification(
                updated.user,
                title,
                detail,
                '/dashboard/organization',
            )

    def perform_destroy(self, instance):
        if instance.role == 'owner':
            raise PermissionDenied(
                'The organization owner membership cannot be removed.'
            )

        instance.delete()


class OrganizationVerificationView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        organization = Organization.objects.filter(pk=pk).first()

        if not organization:
            return Response(
                {'detail': 'Organization not found.'},
                status=404,
            )

        new_status = request.data.get('verification_status')

        if new_status not in {
            'approved',
            'under_review',
            'rejected',
            'pending',
        }:
            return Response(
                {
                    'verification_status': (
                        'Use pending, under_review, approved, or rejected.'
                    )
                },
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
                'Organization verification updated',
                (
                    f'{organization.name} was {new_status}.'
                    + (
                        f' Feedback: {organization.verification_feedback}'
                        if organization.verification_feedback
                        else ''
                    )
                ),
                '/dashboard/publisher',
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
            queryset = queryset.filter(
                verification_status=status_filter
            )

        return queryset.order_by('-created_at')


class IndividualPublisherVerificationListView(generics.ListAPIView):
    serializer_class = IndividualPublisherProfileSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = IndividualPublisherProfile.objects.all()
        status_filter = self.request.query_params.get('status')

        if status_filter:
            queryset = queryset.filter(
                verification_status=status_filter
            )

        return queryset.order_by('-created_at')


class IndividualPublisherVerificationView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        profile = IndividualPublisherProfile.objects.filter(
            pk=pk
        ).first()

        if not profile:
            return Response(
                {'detail': 'Individual publisher not found.'},
                status=404,
            )

        new_status = request.data.get('verification_status')

        if new_status not in {
            'approved',
            'under_review',
            'rejected',
            'pending',
        }:
            return Response(
                {
                    'verification_status': (
                        'Use pending, under_review, approved, or rejected.'
                    )
                },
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
            'Publisher verification updated',
            (
                f'Your publisher profile was {new_status}.'
                + (
                    f' Feedback: {profile.verification_feedback}'
                    if profile.verification_feedback
                    else ''
                )
            ),
            '/dashboard/publisher',
        )

        PublisherVerificationDecision.objects.create(
            individual=profile,
            administrator=request.user,
            decision=new_status,
            feedback=profile.verification_feedback,
        )

        return Response(
            IndividualPublisherProfileSerializer(profile).data
        )

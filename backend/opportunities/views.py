from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import generics
from rest_framework.permissions import (
    IsAuthenticatedOrReadOnly,
    BasePermission,
)

from .models import (
    Opportunity,
    OpportunityModerationDecision,
)
from notifications.services import notify_opportunity_publishers

from .serializers import OpportunitySerializer


class IsOpportunityPublisherOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method != 'POST':
            return True
        if not request.user or not request.user.is_authenticated:
            return False

        organization_id = request.data.get('organization')
        if organization_id:
            from organizations.models import Organization, OrganizationMembership
            membership = OrganizationMembership.objects.filter(
                organization_id=organization_id,
                user=request.user,
                status='active',
                role__in=['owner', 'editor', 'publisher'],
            ).select_related('organization').first()
            return bool(
                membership
                and membership.organization.verification_status == 'approved'
            )

        from organizations.models import IndividualPublisherProfile
        return IndividualPublisherProfile.objects.filter(
            user=request.user,
            verification_status='approved',
        ).exists()

    def has_object_permission(self, request, view, obj):
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        if request.user.is_staff:
            return True

        if obj.publisher_user == request.user:
            return True

        if obj.organization:
            return obj.organization.memberships.filter(
                user=request.user,
                status='active',
                role__in=['owner', 'editor', 'publisher']
            ).exists()

        return False


class OpportunityListCreateView(generics.ListCreateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticatedOrReadOnly, IsOpportunityPublisherOrReadOnly]

    def get_queryset(self):
        queryset = Opportunity.objects.filter(status='approved')

        category = self.request.query_params.get('category')
        county = self.request.query_params.get('county')
        remote = self.request.query_params.get('remote')
        opportunity_type = self.request.query_params.get('type')
        deadline = self.request.query_params.get('deadline')
        sort = self.request.query_params.get('sort')
        search = self.request.query_params.get('search')

        if category:
            queryset = queryset.filter(category=category)

        if county:
            queryset = queryset.filter(county__icontains=county)

        if remote == 'true':
            queryset = queryset.filter(is_remote=True)
        elif remote == 'false':
            queryset = queryset.filter(is_remote=False)

        if opportunity_type:
            queryset = queryset.filter(opportunity_type=opportunity_type)

        if deadline == 'open':
            queryset = queryset.filter(
                Q(deadline__isnull=True) | Q(deadline__gte=timezone.localdate())
            )
        elif deadline == 'week':
            queryset = queryset.filter(
                deadline__range=[
                    timezone.localdate(),
                    timezone.localdate() + timedelta(days=7),
                ]
            )

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(eligibility__icontains=search) |
                Q(publisher_user__first_name__icontains=search) |
                Q(publisher_user__last_name__icontains=search) |
                Q(publisher_user__email__icontains=search) |
                Q(organization__name__icontains=search)
            )

        if sort == 'deadline':
            queryset = queryset.order_by('deadline')
        elif sort == 'title':
            queryset = queryset.order_by('title')
        elif sort == 'oldest':
            queryset = queryset.order_by('created_at')
        else:
            queryset = queryset.order_by('-created_at')

        return queryset


class OpportunityDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [
        IsAuthenticatedOrReadOnly,
        IsOpportunityPublisherOrReadOnly,
    ]

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Opportunity.objects.filter(status='approved')

        return Opportunity.objects.filter(
            Q(status='approved') |
            Q(publisher_user=self.request.user) |
            Q(
                organization__memberships__user=self.request.user,
                organization__memberships__status='active'
            )
        ).distinct()

    def patch(self, request, *args, **kwargs):
        opportunity = self.get_object()
        if opportunity.status in {'approved', 'rejected'}:
            material_fields = {
                'title', 'description', 'category', 'opportunity_type',
                'county', 'is_remote', 'eligibility',
                'required_qualifications', 'benefits', 'application_url',
                'deadline', 'supporting_document',
            }
            if material_fields.intersection(request.data.keys()):
                response = super().patch(request, *args, **kwargs)
                opportunity.status = 'pending'
                opportunity.moderation_feedback = ''
                opportunity.reviewed_by = None
                opportunity.reviewed_at = None
                opportunity.save(update_fields=[
                    'status',
                    'moderation_feedback',
                    'reviewed_by',
                    'reviewed_at',
                ])
                return response
        return super().patch(request, *args, **kwargs)
    
class MyOpportunitiesView(generics.ListAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        user = self.request.user

        return Opportunity.objects.filter(
            Q(publisher_user=user) |
            Q(
                organization__memberships__user=user,
                organization__memberships__status='active',
                organization__memberships__role__in=[
                    'owner', 'editor', 'publisher'
                ]
            )
        ).distinct()


class RelatedOpportunitiesView(generics.ListAPIView):
    serializer_class = OpportunitySerializer

    def get_queryset(self):
        opportunity = Opportunity.objects.filter(
            pk=self.kwargs['pk'],
            status='approved',
        ).first()
        if not opportunity:
            return Opportunity.objects.none()
        return Opportunity.objects.filter(
            status='approved',
            category=opportunity.category,
        ).exclude(pk=opportunity.pk).order_by('-created_at')[:4]


class OpportunityModerationView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        opportunity = Opportunity.objects.filter(pk=pk).first()
        if not opportunity:
            return Response({'detail': 'Opportunity not found.'}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('status')
        if new_status not in {'approved', 'rejected', 'closed', 'expired'}:
            return Response(
                {'status': 'Use approved, rejected, closed, or expired.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        opportunity.status = new_status
        opportunity.moderation_feedback = request.data.get(
            'moderation_feedback',
            opportunity.moderation_feedback,
        )
        opportunity.reviewed_by = request.user
        opportunity.reviewed_at = timezone.now()
        opportunity.save(update_fields=[
            'status',
            'moderation_feedback',
            'reviewed_by',
            'reviewed_at',
            'updated_at',
        ])
        notify_opportunity_publishers(
            opportunity,
            "Opportunity review completed",
            f'Your opportunity "{opportunity.title}" was {new_status}.'
            + (f" Feedback: {opportunity.moderation_feedback}" if opportunity.moderation_feedback else ""),
            f"/opportunities/{opportunity.pk}",
        )
        OpportunityModerationDecision.objects.create(
            opportunity=opportunity,
            administrator=request.user,
            decision=new_status,
            feedback=opportunity.moderation_feedback,
        )
        return Response(OpportunitySerializer(opportunity).data)


class OpportunityCloseView(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def patch(self, request, pk):
        opportunity = Opportunity.objects.filter(pk=pk).first()
        if not opportunity:
            return Response({'detail': 'Opportunity not found.'}, status=404)
        if not request.user.is_staff:
            authorized = False
            if opportunity.publisher_user == request.user:
                authorized = True
            elif opportunity.organization:
                authorized = opportunity.organization.memberships.filter(
                    user=request.user,
                    status='active',
                    role__in=['owner', 'editor', 'publisher'],
                ).exists()
            if not authorized:
                return Response(
                    {'detail': 'You do not own this opportunity.'},
                    status=403,
                )
        if opportunity.status not in {'approved', 'pending'}:
            return Response(
                {'detail': 'This opportunity cannot be closed.'},
                status=400,
            )
        opportunity.status = 'closed'
        opportunity.save(update_fields=['status', 'updated_at'])
        return Response(OpportunitySerializer(opportunity).data)


class OpportunityModerationListView(generics.ListAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = Opportunity.objects.all()
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(organization__name__icontains=search)
            )
        return queryset.order_by('-created_at')

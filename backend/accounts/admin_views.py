from django.contrib.auth import get_user_model
from django.db.models import Count
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from applications.models import Application
from opportunities.models import Opportunity
from organizations.models import Organization
from payments.models import Payment


class AdminOverviewView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response({
            'registered_users': get_user_model().objects.count(),
            'opportunities': Opportunity.objects.count(),
            'approved_opportunities': Opportunity.objects.filter(status='approved').count(),
            'applications': Application.objects.count(),
            'organizations': Organization.objects.count(),
            'pending_organizations': Organization.objects.filter(
                verification_status='pending'
            ).count(),
            'payment_total_completed': Payment.objects.filter(
                status='completed'
            ).aggregate(total=Count('id'))['total'],
            'opportunities_by_category': list(
                Opportunity.objects.values('category').annotate(count=Count('id')).order_by('-count')
            ),
            'application_status_breakdown': list(
                Application.objects.values('status').annotate(count=Count('id')).order_by('-count')
            ),
        })

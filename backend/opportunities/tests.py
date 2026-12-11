from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from organizations.models import (
    IndividualPublisherProfile,
    Organization,
    OrganizationMembership,
)
from opportunities.models import Opportunity


DEMO_EMAIL = "testuser@mwangaza.com"


@override_settings(DEBUG=True, DEVELOPMENT_USER_EMAIL=DEMO_EMAIL)
class OpportunityDevelopmentAuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
        )
        self.client = APIClient()

    def test_individual_publisher_creates_opportunity_without_jwt(self):
        IndividualPublisherProfile.objects.create(
            user=self.user,
            verification_status="verified",
        )

        response = self.client.post(
            "/api/opportunities/",
            {
                "title": "Demo opportunity",
                "description": "A test opportunity",
                "category": "employment",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        opportunity = Opportunity.objects.get(pk=response.data["id"])
        self.assertEqual(opportunity.publisher_user, self.user)

    def test_organization_membership_still_controls_publishing(self):
        organization = Organization.objects.create(
            name="Demo organization",
            organization_type="company",
            email="org@example.com",
            verification_status="verified",
        )
        payload = {
            "title": "Organization opportunity",
            "description": "A test opportunity",
            "category": "employment",
            "organization": organization.pk,
        }

        denied = self.client.post(
            "/api/opportunities/",
            payload,
            format="json",
        )
        self.assertEqual(denied.status_code, 400)

        OrganizationMembership.objects.create(
            organization=organization,
            user=self.user,
            role="editor",
            status="active",
        )
        allowed = self.client.post(
            "/api/opportunities/",
            payload,
            format="json",
        )

        self.assertEqual(allowed.status_code, 201, allowed.data)
        opportunity = Opportunity.objects.get(pk=allowed.data["id"])
        self.assertEqual(opportunity.organization, organization)

    def test_authorized_publisher_can_edit_opportunity_without_jwt(self):
        opportunity = Opportunity.objects.create(
            title="Original title",
            description="Original description",
            category="employment",
            publisher_user=self.user,
            status="pending",
        )

        response = self.client.patch(
            f"/api/opportunities/{opportunity.pk}/",
            {"title": "Updated title"},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.title, "Updated title")

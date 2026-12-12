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


class OpportunityAuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_individual_publisher_creates_opportunity_without_jwt(self):
        IndividualPublisherProfile.objects.create(
            user=self.user,
            verification_status="approved",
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
            verification_status="approved",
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
        self.assertEqual(denied.status_code, 403)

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

    def test_unverified_individual_cannot_create_opportunity(self):
        IndividualPublisherProfile.objects.create(
            user=self.user,
            verification_status="pending",
        )
        response = self.client.post(
            "/api/opportunities/",
            {
                "title": "Unverified opportunity",
                "description": "Must not be accepted",
                "category": "employment",
            },
            format="json",
        )
        self.assertIn(response.status_code, (403, 400))


    def test_publisher_cannot_approve_own_opportunity_through_serializer(self):
        IndividualPublisherProfile.objects.create(
            user=self.user,
            verification_status="approved",
        )
        opportunity = Opportunity.objects.create(
            title="Awaiting approval",
            description="Still needs administrator review",
            category="employment",
            publisher_user=self.user,
            status="pending",
        )

        response = self.client.patch(
            f"/api/opportunities/{opportunity.pk}/",
            {
                "status": "approved",
                "moderation_feedback": "Self-approved",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.status, "pending")
        self.assertEqual(opportunity.moderation_feedback, "")

    def test_unrelated_user_cannot_edit_another_publishers_opportunity(self):
        owner = get_user_model().objects.create_user(
            email="other-publisher@example.com",
            password="test-password",
        )
        opportunity = Opportunity.objects.create(
            title="Another publisher's listing",
            description="Private pending listing",
            category="employment",
            publisher_user=owner,
            status="pending",
        )

        response = self.client.patch(
            f"/api/opportunities/{opportunity.pk}/",
            {"title": "Unauthorized change"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.title, "Another publisher's listing")

    def test_pending_opportunity_is_not_public_and_administrator_can_approve(self):
        IndividualPublisherProfile.objects.create(
            user=self.user,
            verification_status="approved",
        )
        created = self.client.post(
            "/api/opportunities/",
            {
                "title": "Pending review",
                "description": "Requires administrator approval",
                "category": "employment",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        opportunity = Opportunity.objects.get(pk=created.data["id"])
        self.assertEqual(opportunity.status, "pending")

        public = APIClient().get(
            f"/api/opportunities/{opportunity.pk}/",
            HTTP_HOST="127.0.0.1",
        )
        self.assertEqual(public.status_code, 404)

        administrator = get_user_model().objects.create_superuser(
            email="admin@example.com",
            password="test-password",
        )
        admin_client = APIClient()
        admin_client.force_authenticate(user=administrator)
        moderated = admin_client.patch(
            f"/api/opportunities/{opportunity.pk}/moderate/",
            {
                "status": "approved",
                "moderation_feedback": "Approved after review",
            },
            format="json",
        )
        self.assertEqual(moderated.status_code, 200, moderated.data)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.status, "approved")
        self.assertEqual(opportunity.reviewed_by, administrator)

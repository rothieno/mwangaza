from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from django.test import TestCase

from .models import (
    IndividualPublisherProfile,
    Organization,
    OrganizationMembership,
)


class PublisherVerificationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="publisher@example.com",
            password="test-password",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_organization_registration_starts_pending(self):
        response = self.client.post(
            "/api/organizations/register/",
            {
                "name": "Test Organization",
                "registration_number": "TEST-001",
                "organization_type": "ngo",
                "description": "A publisher organization",
                "physical_address": "Nairobi",
                "county": "Nairobi",
                "email": "organization@example.com",
                "phone": "0712345678",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        organization = Organization.objects.get(pk=response.data["id"])
        self.assertEqual(organization.verification_status, "pending")

    def test_individual_publisher_resubmits_after_rejection(self):
        self.user.role = "individual"
        self.user.save(update_fields=["role"])
        profile = IndividualPublisherProfile.objects.create(
            user=self.user,
            full_name="Test Publisher",
            verification_status="rejected",
            verification_feedback="Add supporting documents",
        )
        response = self.client.patch(
            "/api/organizations/publisher/profile/",
            {
                "professional_background": "Software professional",
                "publishing_reason": "Support young developers",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        profile.refresh_from_db()
        self.assertEqual(profile.verification_status, "pending")
        self.assertEqual(profile.verification_feedback, "")


    def test_new_organization_member_remains_pending_even_if_active_is_submitted(self):
        organization = Organization.objects.create(
            name="Owner Organization",
            organization_type="ngo",
            email="owner-org@example.com",
        )
        OrganizationMembership.objects.create(
            organization=organization,
            user=self.user,
            role="owner",
            status="active",
        )
        member = get_user_model().objects.create_user(
            email="new-member@example.com",
            password="test-password",
        )

        response = self.client.post(
            "/api/organizations/memberships/",
            {
                "organization": organization.pk,
                "user": member.pk,
                "role": "publisher",
                "status": "active",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        membership = OrganizationMembership.objects.get(
            organization=organization,
            user=member,
        )
        self.assertEqual(membership.status, "pending")
        self.assertEqual(membership.role, "publisher")

    def test_owner_role_cannot_be_assigned_through_member_creation(self):
        organization = Organization.objects.create(
            name="Owner Organization",
            organization_type="ngo",
            email="owner-org@example.com",
        )
        OrganizationMembership.objects.create(
            organization=organization,
            user=self.user,
            role="owner",
            status="active",
        )
        member = get_user_model().objects.create_user(
            email="attempted-owner@example.com",
            password="test-password",
        )

        response = self.client.post(
            "/api/organizations/memberships/",
            {
                "organization": organization.pk,
                "user": member.pk,
                "role": "owner",
                "status": "active",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            OrganizationMembership.objects.filter(
                organization=organization,
                user=member,
            ).exists()
        )


    def test_youth_cannot_access_individual_publisher_profile_or_change_role(self):
        response = self.client.get("/api/organizations/publisher/profile/")

        self.assertEqual(response.status_code, 403)
        self.user.refresh_from_db()
        self.assertEqual(self.user.role, "youth")
        self.assertFalse(
            IndividualPublisherProfile.objects.filter(user=self.user).exists()
        )

    def test_only_administrator_can_verify_publisher(self):
        organization = Organization.objects.create(
            name="Pending Organization",
            registration_number="PENDING-1",
            organization_type="ngo",
            email="pending@example.com",
        )
        response = self.client.patch(
            f"/api/organizations/{organization.pk}/verify/",
            {
                "verification_status": "approved",
                "verification_feedback": "Verified",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)

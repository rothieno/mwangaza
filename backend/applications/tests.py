from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from applications.models import Application, SavedOpportunity
from opportunities.models import Opportunity
from notifications.models import Notification


DEMO_EMAIL = "testuser@mwangaza.com"


class ApplicationAuthenticationTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
            first_name="Test",
            last_name="Applicant",
        )
        self.publisher = user_model.objects.create_user(
            email="publisher@example.com",
            password="test-password",
            first_name="Sample",
            last_name="Publisher",
        )
        self.opportunity = Opportunity.objects.create(
            title="Approved opportunity",
            description="An opportunity for API tests",
            category="employment",
            publisher_user=self.publisher,
            status="approved",
            eligibility="Must be a youth applicant",
            required_qualifications="CV submitted",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)


    def submit_eligibility_report(self, application, report=None):
        admin = get_user_model().objects.create_user(
            email=f"admin-{application.pk}@example.com",
            password="test-password",
            is_staff=True,
        )
        self.client.force_authenticate(user=admin)
        report = report or {
            "Must be a youth applicant": True,
            "CV submitted": True,
        }
        return self.client.patch(
            f"/api/applications/{application.pk}/eligibility-review/",
            {
                "eligibility_report": report,
                "eligibility_report_notes": "Applicant evidence checked.",
                "eligibility_passed": all(report.values()),
            },
            format="json",
        )

    def test_apply_and_save_use_demo_user_without_jwt(self):
        application_response = self.client.post(
            "/api/applications/applications/",
            {"opportunity": self.opportunity.pk},
            format="json",
        )
        saved_response = self.client.post(
            "/api/applications/saved/",
            {"opportunity": self.opportunity.pk},
            format="json",
        )

        self.assertEqual(
            application_response.status_code,
            201,
            application_response.data,
        )
        self.assertEqual(saved_response.status_code, 201, saved_response.data)
        self.assertEqual(
            application_response.data["opportunity_title"],
            self.opportunity.title,
        )
        self.assertEqual(
            saved_response.data["opportunity_title"],
            self.opportunity.title,
        )
        self.assertTrue(
            Application.objects.filter(
                applicant=self.user,
                opportunity=self.opportunity,
            ).exists()
        )
        self.assertTrue(
            SavedOpportunity.objects.filter(
                user=self.user,
                opportunity=self.opportunity,
            ).exists()
        )

    def test_publisher_application_list_includes_applicant_details(self):
        self.opportunity.publisher_user = self.user
        self.opportunity.save(update_fields=["publisher_user"])
        application = Application.objects.create(
            applicant=self.publisher,
            opportunity=self.opportunity,
        )

        response = self.client.get("/api/applications/publisher/")

        self.assertEqual(response.status_code, 200, response.data)
        result = response.data.get("results", response.data)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["id"], application.pk)
        self.assertEqual(result[0]["applicant_name"], "Sample Publisher")
        self.assertEqual(
            result[0]["applicant_email"],
            self.publisher.email,
        )
        self.assertEqual(
            result[0]["opportunity_title"],
            self.opportunity.title,
        )

    def test_publisher_cannot_review_own_application(self):
        application = Application.objects.create(
            applicant=self.user,
            opportunity=self.opportunity,
        )

        self.opportunity.publisher_user = self.user
        self.opportunity.save(update_fields=["publisher_user"])

        list_response = self.client.get("/api/applications/publisher/")
        self.assertEqual(list_response.status_code, 200, list_response.data)
        listed = list_response.data.get("results", list_response.data)
        self.assertEqual(listed, [])

        status_response = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "shortlisted"},
            format="json",
        )
        self.assertEqual(status_response.status_code, 404, status_response.data)

        application.refresh_from_db()
        self.assertEqual(application.status, "pending")

    def test_publisher_can_review_another_applicants_application(self):
        self.opportunity.publisher_user = self.user
        self.opportunity.save(update_fields=["publisher_user"])
        application = Application.objects.create(
            applicant=self.publisher,
            opportunity=self.opportunity,
        )

        self.assertEqual(self.submit_eligibility_report(application).status_code, 200)
        self.client.force_authenticate(user=self.user)
        response = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "accepted"},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        application.refresh_from_db()
        self.assertEqual(application.status, "accepted")

    def test_publisher_cannot_decide_before_admin_eligibility_report(self):
        self.opportunity.publisher_user = self.user
        self.opportunity.save(update_fields=["publisher_user"])
        application = Application.objects.create(applicant=self.publisher, opportunity=self.opportunity)
        response = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "accepted"},
            format="json",
        )
        self.assertEqual(response.status_code, 400, response.data)
        application.refresh_from_db()
        self.assertEqual(application.status, "pending")

    def test_admin_eligibility_report_notifies_publisher_and_keeps_application_pending(self):
        application = Application.objects.create(applicant=self.user, opportunity=self.opportunity)
        response = self.submit_eligibility_report(application)
        self.assertEqual(response.status_code, 200, response.data)
        application.refresh_from_db()
        self.assertEqual(application.status, "pending")
        self.assertTrue(application.eligibility_passed)
        self.assertIsNotNone(application.eligibility_reviewed_at)
        publisher_notice = Notification.objects.get(
            recipient=self.publisher,
            title="Eligibility review completed",
        )
        self.assertIn(self.opportunity.title, publisher_notice.message)


    def test_admin_immediately_rejects_failed_eligibility_and_notifies_youth(self):
        application = Application.objects.create(
            applicant=self.user,
            opportunity=self.opportunity,
        )
        report = {
            "Must be a youth applicant": True,
            "CV submitted": False,
        }

        response = self.submit_eligibility_report(application, report)

        self.assertEqual(response.status_code, 200, response.data)
        application.refresh_from_db()
        self.assertEqual(application.status, "rejected")
        self.assertFalse(application.eligibility_passed)
        self.assertIn("CV submitted", application.decision_reason)
        self.assertIsNotNone(application.eligibility_reviewed_at)
        notice = Notification.objects.get(
            recipient=self.user,
            title="Application unsuccessful - eligibility requirements not met",
        )
        self.assertIn("CV submitted", notice.message)
        self.assertFalse(
            Notification.objects.filter(
                recipient=self.publisher,
                title="Eligibility review completed",
            ).exists()
        )

    def test_admin_cannot_submit_a_partial_eligibility_checklist(self):
        application = Application.objects.create(applicant=self.user, opportunity=self.opportunity)
        response = self.submit_eligibility_report(
            application,
            {"Must be a youth applicant": True},
        )
        self.assertEqual(response.status_code, 400, response.data)

    def test_applying_notifies_the_opportunity_publisher(self):
        self.opportunity.publisher_user = self.publisher
        self.opportunity.save(update_fields=["publisher_user"])

        response = self.client.post(
            "/api/applications/applications/",
            {"opportunity": self.opportunity.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        notification = Notification.objects.get(recipient=self.publisher)
        self.assertEqual(notification.title, "New application received")
        self.assertIn(self.opportunity.title, notification.message)

    def test_application_status_change_notifies_the_applicant(self):
        application = Application.objects.create(
            applicant=self.user,
            opportunity=self.opportunity,
        )
        self.client.force_authenticate(user=self.publisher)

        self.assertEqual(self.submit_eligibility_report(application).status_code, 200)
        self.client.force_authenticate(user=self.publisher)
        response = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "rejected", "decision_reason": "The application did not meet the published requirements."},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        notification = Notification.objects.get(recipient=self.user, title="Application status updated")
        self.assertEqual(notification.title, "Application status updated")
        self.assertIn("rejected", notification.message.lower())

    def test_rejection_requires_a_reason_after_eligibility_review(self):
        self.opportunity.publisher_user = self.user
        self.opportunity.save(update_fields=["publisher_user"])
        application = Application.objects.create(applicant=self.publisher, opportunity=self.opportunity)
        self.assertEqual(self.submit_eligibility_report(application).status_code, 200)
        self.client.force_authenticate(user=self.user)

        missing_reason = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "rejected"},
            format="json",
        )
        self.assertEqual(missing_reason.status_code, 400, missing_reason.data)

        response = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "rejected", "decision_reason": "The required CV was not submitted."},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        application.refresh_from_db()
        self.assertEqual(application.status, "rejected")
        self.assertEqual(application.review_history.count(), 2)
        self.assertTrue(application.review_history.filter(reviewer=self.user).exists())
        self.assertIsNotNone(application.reviewed_at)

    def test_administrator_can_view_applications_but_cannot_change_publisher_decisions(self):
        self.opportunity.publisher_user = self.publisher
        self.opportunity.save(update_fields=["publisher_user"])
        application = Application.objects.create(
            applicant=self.user,
            opportunity=self.opportunity,
        )
        admin = get_user_model().objects.create_user(
            email="admin@example.com",
            password="test-password",
            is_staff=True,
        )
        self.client.force_authenticate(user=admin)

        list_response = self.client.get("/api/applications/publisher/")
        self.assertEqual(list_response.status_code, 200, list_response.data)
        results = list_response.data.get("results", list_response.data)
        self.assertEqual(len(results), 1)

        update_response = self.client.patch(
            f"/api/applications/{application.pk}/status/",
            {"status": "accepted"},
            format="json",
        )
        self.assertEqual(update_response.status_code, 403, update_response.data)
        application.refresh_from_db()
        self.assertEqual(application.status, "pending")

    def test_saved_opportunity_can_be_removed_without_jwt(self):
        saved = SavedOpportunity.objects.create(
            user=self.user,
            opportunity=self.opportunity,
        )

        response = self.client.delete(
            f"/api/applications/saved/{saved.pk}/"
        )

        self.assertEqual(response.status_code, 204, response.data)
        self.assertFalse(SavedOpportunity.objects.filter(pk=saved.pk).exists())

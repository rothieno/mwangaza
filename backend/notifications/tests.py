from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Notification


class NotificationApiTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            email="notifications-user@example.com",
            password="test-password",
        )
        self.other_user = user_model.objects.create_user(
            email="other-notifications-user@example.com",
            password="test-password",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.notification = Notification.objects.create(
            recipient=self.user,
            title="Application update",
            message="Your application was shortlisted.",
            link="/dashboard/applications",
        )
        self.other_notification = Notification.objects.create(
            recipient=self.other_user,
            title="Private update",
            message="This belongs to another account.",
        )

    def test_user_only_sees_their_own_notifications(self):
        response = self.client.get("/api/notifications/")

        self.assertEqual(response.status_code, 200, response.data)
        results = response.data.get("results", response.data)
        self.assertEqual([item["id"] for item in results], [self.notification.pk])

    def test_unread_count_only_includes_current_users_unread_notifications(self):
        response = self.client.get("/api/notifications/unread-count/")

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["unread_count"], 1)

    def test_user_can_mark_one_notification_as_read(self):
        response = self.client.patch(
            f"/api/notifications/{self.notification.pk}/read/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.notification.refresh_from_db()
        self.assertTrue(self.notification.is_read)

    def test_user_cannot_mark_another_users_notification_as_read(self):
        response = self.client.patch(
            f"/api/notifications/{self.other_notification.pk}/read/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 404)
        self.other_notification.refresh_from_db()
        self.assertFalse(self.other_notification.is_read)

    def test_user_can_mark_all_their_notifications_as_read(self):
        second = Notification.objects.create(
            recipient=self.user,
            title="Another update",
            message="A second update.",
        )

        response = self.client.post("/api/notifications/read-all/")

        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(
            Notification.objects.filter(
                recipient=self.user,
                is_read=False,
            ).exists()
        )
        second.refresh_from_db()
        self.assertTrue(second.is_read)

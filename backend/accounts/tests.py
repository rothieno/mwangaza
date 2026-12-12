from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient


DEMO_EMAIL = "testuser@mwangaza.com"


class AccountAuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_account_profile_is_available_with_jwt(self):
        response = APIClient().get("/api/accounts/profile/")

        self.assertEqual(response.status_code, 401)
        authenticated = self.client.get("/api/accounts/profile/")
        self.assertEqual(authenticated.status_code, 200)
        self.assertEqual(self.user.youth_profile.user_id, self.user.id)

    def test_login_returns_jwt_and_authenticates_profile(self):
        registered_user = get_user_model().objects.create_user(
            email="registered@example.com",
            password="test-password",
        )
        client = APIClient()

        login_response = client.post(
            "/api/token/",
            {
                "email": registered_user.email,
                "password": "test-password",
            },
            format="json",
        )

        self.assertEqual(login_response.status_code, 200, login_response.data)
        self.assertIn("access", login_response.data)
        self.assertIn("refresh", login_response.data)

        client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_response.data['access']}"
        )
        profile_response = client.get("/api/accounts/profile/")

        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(
            profile_response.data["id"],
            registered_user.youth_profile.id,
        )

    def test_profile_can_be_updated_with_jwt(self):
        response = self.client.patch(
            "/api/accounts/profile/",
            {
                "county": "Nairobi",
                "education_level": "Diploma",
                "career_interests": "Software development",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.user.youth_profile.refresh_from_db()
        self.assertEqual(self.user.youth_profile.county, "Nairobi")
        self.assertEqual(
            self.user.youth_profile.career_interests,
            "Software development",
        )

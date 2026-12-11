from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.test import TestCase, override_settings
from rest_framework.test import APIClient, APIRequestFactory

from accounts.permissions.development import (
    DevelopmentUserAuthentication,
    DevelopmentUserPermission,
)


DEMO_EMAIL = "testuser@mwangaza.com"


@override_settings(DEBUG=True, DEVELOPMENT_USER_EMAIL=DEMO_EMAIL)
class DevelopmentAuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email=DEMO_EMAIL,
            password="test-password",
        )

    def test_authenticator_resolves_configured_user_without_credentials(self):
        request = APIRequestFactory().get("/api/accounts/profile/")

        user, auth = DevelopmentUserAuthentication().authenticate(request)

        self.assertEqual(user, self.user)
        self.assertIsNone(auth)

    def test_account_profile_is_available_without_jwt(self):
        response = APIClient().get("/api/accounts/profile/")

        self.assertEqual(response.status_code, 200)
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

    def test_profile_can_be_updated_without_jwt(self):
        response = APIClient().patch(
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

    @override_settings(DEBUG=False)
    def test_authenticator_does_not_supply_demo_user_when_debug_is_off(self):
        request = APIRequestFactory().get("/api/accounts/profile/")

        self.assertIsNone(
            DevelopmentUserAuthentication().authenticate(request)
        )
        self.assertFalse(
            DevelopmentUserPermission().has_permission(
                type("Request", (), {"user": AnonymousUser()})(),
                None,
            )
        )

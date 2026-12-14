from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.core.files.uploadedfile import SimpleUploadedFile
from .models import YouthDocument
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


    def test_youth_can_upload_list_and_delete_own_documents(self):
        upload = SimpleUploadedFile('certificate.pdf', b'%PDF-1.4 sample', content_type='application/pdf')
        response = self.client.post(
            '/api/accounts/documents/',
            {'title': 'KCSE certificate', 'document_type': 'certificate', 'file': upload},
            format='multipart',
        )
        self.assertEqual(response.status_code, 201, response.data)
        document = YouthDocument.objects.get(user=self.user)
        self.assertEqual(document.title, 'KCSE certificate')

        list_response = self.client.get('/api/accounts/documents/')
        self.assertEqual(list_response.status_code, 200, list_response.data)
        # The API uses global pagination, so documents are returned in `results`.
        self.assertEqual(list_response.data['count'], 1)
        self.assertEqual(len(list_response.data['results']), 1)

        delete_response = self.client.delete(f'/api/accounts/documents/{document.pk}/')
        self.assertEqual(delete_response.status_code, 204)
        self.assertFalse(YouthDocument.objects.filter(pk=document.pk).exists())

    def test_youth_document_upload_rejects_unsupported_file_types(self):
        upload = SimpleUploadedFile('script.exe', b'not allowed', content_type='application/octet-stream')
        response = self.client.post(
            '/api/accounts/documents/',
            {'title': 'Unknown file', 'document_type': 'other', 'file': upload},
            format='multipart',
        )
        self.assertEqual(response.status_code, 400, response.data)

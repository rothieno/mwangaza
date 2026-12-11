from django.db import models
from django.conf import settings


class Organization(models.Model):

    ORGANIZATION_TYPES = [
        ('company', 'Company'),
        ('ngo', 'NGO'),
        ('government', 'Government Institution'),
        ('educational', 'Educational Institution'),
        ('community', 'Community Organization'),
        ('other', 'Other'),
    ]

    VERIFICATION_STATUS = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    ]

    name = models.CharField(max_length=200)

    organization_type = models.CharField(
        max_length=50,
        choices=ORGANIZATION_TYPES
    )

    description = models.TextField(blank=True)

    email = models.EmailField()

    phone = models.CharField(max_length=20, blank=True)

    website = models.URLField(blank=True)

    county = models.CharField(max_length=100, blank=True)

    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_STATUS,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class IndividualPublisherProfile(models.Model):

    VERIFICATION_STATUS = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='publisher_profile'
    )

    professional_title = models.CharField(
        max_length=150,
        blank=True
    )

    biography = models.TextField(blank=True)

    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_STATUS,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} - Individual Publisher"


class OrganizationMembership(models.Model):

    MEMBERSHIP_ROLES = [
        ('owner', 'Owner'),
        ('editor', 'Editor'),
        ('publisher', 'Publisher'),
    ]

    MEMBERSHIP_STATUS = [
        ('pending', 'Pending'),
        ('active', 'Active'),
        ('suspended', 'Suspended'),
    ]

    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='memberships'
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='organization_memberships'
    )

    role = models.CharField(
        max_length=20,
        choices=MEMBERSHIP_ROLES,
        default='publisher'
    )

    status = models.CharField(
        max_length=20,
        choices=MEMBERSHIP_STATUS,
        default='pending'
    )

    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['organization', 'user'],
                name='unique_organization_membership'
            )
        ]

    def __str__(self):
        return f"{self.user.email} - {self.organization.name}"
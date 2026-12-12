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
        ('under_review', 'Under Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    name = models.CharField(max_length=200)
    registration_number = models.CharField(max_length=100, blank=True)

    organization_type = models.CharField(
        max_length=50,
        choices=ORGANIZATION_TYPES
    )

    description = models.TextField(blank=True)
    physical_address = models.TextField(blank=True)

    email = models.EmailField()

    phone = models.CharField(max_length=20, blank=True)

    website = models.URLField(blank=True)

    county = models.CharField(max_length=100, blank=True)
    logo = models.ImageField(upload_to='organization_logos/', blank=True, null=True)
    verification_document = models.FileField(
        upload_to='organization_verification/',
        blank=True,
        null=True,
    )

    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_STATUS,
        default='pending'
    )
    verification_feedback = models.TextField(blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_organizations',
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class IndividualPublisherProfile(models.Model):

    VERIFICATION_STATUS = [
        ('pending', 'Pending'),
        ('under_review', 'Under Review'),
        ('approved', 'Approved'),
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
    full_name = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    professional_background = models.TextField(blank=True)
    occupation = models.CharField(max_length=200, blank=True)
    publishing_reason = models.TextField(blank=True)

    biography = models.TextField(blank=True)
    county = models.CharField(max_length=100, blank=True)
    verification_document = models.FileField(
        upload_to='publisher_verification/',
        blank=True,
        null=True,
    )

    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_STATUS,
        default='pending'
    )
    verification_feedback = models.TextField(blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_individual_publishers',
    )
    verified_at = models.DateTimeField(null=True, blank=True)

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


class PublisherVerificationDecision(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('under_review', 'Under Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='verification_decisions',
    )
    individual = models.ForeignKey(
        IndividualPublisherProfile,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='verification_decisions',
    )
    administrator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='publisher_verification_decisions',
    )
    decision = models.CharField(max_length=20, choices=STATUS_CHOICES)
    feedback = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(organization__isnull=False, individual__isnull=True)
                    |
                    models.Q(organization__isnull=True, individual__isnull=False)
                ),
                name='publisher_verification_exactly_one_target',
            )
        ]
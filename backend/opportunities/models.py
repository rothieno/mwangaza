from django.db import models
from django.conf import settings


class Opportunity(models.Model):

    CATEGORIES = [
        ('employment', 'Employment'),
        ('internship', 'Internship'),
        ('attachment', 'Industrial Attachment'),
        ('scholarship', 'Scholarship'),
        ('training', 'Training'),
        ('entrepreneurship', 'Entrepreneurship'),
        ('mentorship', 'Mentorship'),
        ('volunteering', 'Volunteering'),
    ]

    OPPORTUNITY_TYPES = [
        ('full_time', 'Full Time'),
        ('part_time', 'Part Time'),
        ('remote', 'Remote'),
        ('hybrid', 'Hybrid'),
        ('physical', 'Physical'),
        ('other', 'Other'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('closed', 'Closed'),
        ('expired', 'Expired'),
    ]

    title = models.CharField(max_length=200)

    description = models.TextField()

    category = models.CharField(
        max_length=30,
        choices=CATEGORIES
    )

    opportunity_type = models.CharField(
        max_length=30,
        choices=OPPORTUNITY_TYPES,
        default='other'
    )

    publisher_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='published_opportunities',
        null=True,
        blank=True
    )

    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='opportunities',
        null=True,
        blank=True
    )

    county = models.CharField(max_length=100, blank=True)

    is_remote = models.BooleanField(default=False)

    eligibility = models.TextField(blank=True)
    required_qualifications = models.TextField(blank=True)
    benefits = models.TextField(blank=True)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=20, blank=True)
    supporting_document = models.FileField(
        upload_to='opportunity_documents/',
        blank=True,
        null=True,
    )

    application_url = models.URLField(blank=True)

    deadline = models.DateField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    moderation_feedback = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_opportunities',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering   = ['-created_at']
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(
                        publisher_user__isnull=False,
                        organization__isnull=True
                    ) |
                    models.Q(
                        publisher_user__isnull=True,
                        organization__isnull=False
                    )
                ),
                name='opportunity_exactly_one_publisher'
            )
        ]

    def __str__(self):
        return self.title


class OpportunityModerationDecision(models.Model):
    STATUS_CHOICES = [
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('closed', 'Closed'),
        ('expired', 'Expired'),
    ]

    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name='moderation_decisions',
    )
    administrator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='opportunity_moderation_decisions',
    )
    decision = models.CharField(max_length=20, choices=STATUS_CHOICES)
    feedback = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
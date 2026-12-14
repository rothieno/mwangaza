
from django.db import models
from django.conf import settings
from opportunities.models import Opportunity


class Application(models.Model):

    STATUS_CHOICES = [
        ('submitted', 'Submitted'),
        ('pending', 'Pending publisher decision'),
        ('under_review', 'Under Review'),
        ('shortlisted', 'Shortlisted'),
        ('additional_info_required', 'Additional information required'),
        ('rejected', 'Rejected'),
        ('accepted', 'Accepted'),
        ('withdrawn', 'Withdrawn'),
    ]

    applicant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='applications'
    )

    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name='applications'
    )

    cover_letter = models.TextField(blank=True)
    cv = models.FileField(upload_to='application_cvs/', blank=True, null=True)
    supporting_document = models.FileField(
        upload_to='application_documents/',
        blank=True,
        null=True,
    )

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default='pending'
    )

    eligibility_score = models.PositiveSmallIntegerField(null=True, blank=True)
    skills_score = models.PositiveSmallIntegerField(null=True, blank=True)
    motivation_score = models.PositiveSmallIntegerField(null=True, blank=True)
    experience_score = models.PositiveSmallIntegerField(null=True, blank=True)
    completeness_score = models.PositiveSmallIntegerField(null=True, blank=True)
    review_notes = models.TextField(blank=True)
    decision_reason = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_applications',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    eligibility_report = models.JSONField(default=dict, blank=True)
    eligibility_report_notes = models.TextField(blank=True)
    eligibility_passed = models.BooleanField(null=True, blank=True)
    eligibility_reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='eligibility_reviewed_applications',
    )
    eligibility_reviewed_at = models.DateTimeField(null=True, blank=True)

    applied_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-applied_at']

        constraints = [
            models.UniqueConstraint(
                fields=['applicant', 'opportunity'],
                name='unique_user_opportunity_application'
            )
        ]

    def __str__(self):
        return f"{self.applicant.email} - {self.opportunity.title}"


class ApplicationReview(models.Model):
    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name='review_history',
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='application_review_events',
    )
    status = models.CharField(max_length=30, choices=Application.STATUS_CHOICES)
    eligibility_score = models.PositiveSmallIntegerField(null=True, blank=True)
    skills_score = models.PositiveSmallIntegerField(null=True, blank=True)
    motivation_score = models.PositiveSmallIntegerField(null=True, blank=True)
    experience_score = models.PositiveSmallIntegerField(null=True, blank=True)
    completeness_score = models.PositiveSmallIntegerField(null=True, blank=True)
    review_notes = models.TextField(blank=True)
    decision_reason = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-reviewed_at']

    def __str__(self):
        return f"Review of application #{self.application_id} - {self.status}"


class SavedOpportunity(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='saved_opportunities'
    )

    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name='saved_by_users'
    )

    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'opportunity'],
                name='unique_saved_opportunity'
            )
        ]

    def __str__(self):
        return f"{self.user.email} saved {self.opportunity.title}"
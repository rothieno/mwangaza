
from django.db import models
from django.conf import settings
from django.db.models import Q
from organizations.models import Organization


class Payment(models.Model):

    PAYMENT_STATUS = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
        ('timed_out', 'Timed Out'),
    ]

    RECIPIENT_TYPES = [
        ('platform', 'Mwangaza Platform'),
        ('organization', 'Organization'),
    ]

    REVIEW_STATUS = [
        ('unreviewed', 'Unreviewed'),
        ('verified', 'Verified'),
        ('flagged', 'Flagged'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments'
    )

    recipient_type = models.CharField(
        max_length=20,
        choices=RECIPIENT_TYPES,
        default='organization',
    )

    organization = models.ForeignKey(
        Organization,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='payments'
    )

    purpose = models.CharField(max_length=200, blank=True)

    amount = models.DecimalField(max_digits=10, decimal_places=2)

    phone_number = models.CharField(max_length=15)

    checkout_request_id = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        unique=True
    )

    merchant_request_id = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    mpesa_receipt_number = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        unique=True
    )

    result_code = models.CharField(
        max_length=10,
        blank=True,
        null=True
    )

    result_description = models.TextField(blank=True)

    callback_data = models.JSONField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS,
        default='pending'
    )

    review_status = models.CharField(
        max_length=20,
        choices=REVIEW_STATUS,
        default='unreviewed',
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_payments',
    )

    reviewed_at = models.DateTimeField(null=True, blank=True)

    review_notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        recipient_type='platform',
                        organization__isnull=True,
                    )
                    |
                    Q(
                        recipient_type='organization',
                        organization__isnull=False,
                    )
                ),
                name='payment_recipient_matches_organization',
            )
        ]

    def __str__(self):
        recipient = (
            'Mwangaza Platform'
            if self.recipient_type == 'platform'
            else str(self.organization)
        )
        return f"{self.amount} - {recipient} - {self.status}"


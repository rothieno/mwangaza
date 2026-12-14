from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def move_unresolved_applications_to_pending(apps, schema_editor):
    Application = apps.get_model('applications', 'Application')
    Application.objects.filter(status__in=['submitted', 'under_review', 'shortlisted', 'additional_info_required']).update(status='pending')


class Migration(migrations.Migration):
    dependencies = [
        ('applications', '0004_application_review_history'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.RunPython(move_unresolved_applications_to_pending, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='application',
            name='status',
            field=models.CharField(
                choices=[
                    ('submitted', 'Submitted'),
                    ('pending', 'Pending publisher decision'),
                    ('under_review', 'Under Review'),
                    ('shortlisted', 'Shortlisted'),
                    ('additional_info_required', 'Additional information required'),
                    ('rejected', 'Rejected'),
                    ('accepted', 'Accepted'),
                    ('withdrawn', 'Withdrawn'),
                ],
                default='pending',
                max_length=30,
            ),
        ),
        migrations.AlterField(
            model_name='applicationreview',
            name='status',
            field=models.CharField(
                choices=[
                    ('submitted', 'Submitted'),
                    ('pending', 'Pending publisher decision'),
                    ('under_review', 'Under Review'),
                    ('shortlisted', 'Shortlisted'),
                    ('additional_info_required', 'Additional information required'),
                    ('rejected', 'Rejected'),
                    ('accepted', 'Accepted'),
                    ('withdrawn', 'Withdrawn'),
                ],
                max_length=30,
            ),
        ),
        migrations.AddField(
            model_name='application',
            name='eligibility_report',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name='application',
            name='eligibility_report_notes',
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name='application',
            name='eligibility_passed',
            field=models.BooleanField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='application',
            name='eligibility_reviewed_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='application',
            name='eligibility_reviewed_by',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='eligibility_reviewed_applications',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]

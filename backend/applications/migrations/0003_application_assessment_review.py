from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ('applications', '0002_application_cv_application_supporting_document'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name='application',
            name='status',
            field=models.CharField(
                choices=[
                    ('submitted', 'Submitted'),
                    ('under_review', 'Under Review'),
                    ('shortlisted', 'Shortlisted'),
                    ('additional_info_required', 'Additional information required'),
                    ('rejected', 'Rejected'),
                    ('accepted', 'Accepted'),
                    ('withdrawn', 'Withdrawn'),
                ],
                default='submitted',
                max_length=30,
            ),
        ),
        migrations.AddField(model_name='application', name='eligibility_score', field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name='application', name='skills_score', field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name='application', name='motivation_score', field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name='application', name='experience_score', field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name='application', name='completeness_score', field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name='application', name='review_notes', field=models.TextField(blank=True)),
        migrations.AddField(model_name='application', name='decision_reason', field=models.TextField(blank=True)),
        migrations.AddField(model_name='application', name='reviewed_at', field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(
            model_name='application',
            name='reviewed_by',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_applications', to=settings.AUTH_USER_MODEL),
        ),
    ]

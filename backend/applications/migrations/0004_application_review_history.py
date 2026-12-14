from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ('applications', '0003_application_assessment_review'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='ApplicationReview',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('status', models.CharField(choices=[
                    ('submitted', 'Submitted'),
                    ('under_review', 'Under Review'),
                    ('shortlisted', 'Shortlisted'),
                    ('additional_info_required', 'Additional information required'),
                    ('rejected', 'Rejected'),
                    ('accepted', 'Accepted'),
                    ('withdrawn', 'Withdrawn'),
                ], max_length=30)),
                ('eligibility_score', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('skills_score', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('motivation_score', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('experience_score', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('completeness_score', models.PositiveSmallIntegerField(blank=True, null=True)),
                ('review_notes', models.TextField(blank=True)),
                ('decision_reason', models.TextField(blank=True)),
                ('reviewed_at', models.DateTimeField(auto_now_add=True)),
                ('application', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='review_history', to='applications.application')),
                ('reviewer', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='application_review_events', to=settings.AUTH_USER_MODEL)),
            ],
            options={'ordering': ['-reviewed_at']},
        ),
    ]

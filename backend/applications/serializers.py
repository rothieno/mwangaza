from rest_framework import serializers
from django.utils import timezone

from .models import Application, ApplicationReview, SavedOpportunity


class ApplicationSerializer(serializers.ModelSerializer):
    opportunity_title = serializers.CharField(
        source='opportunity.title',
        read_only=True,
    )

    class Meta:
        model = Application
        fields = [
            'id',
            'opportunity',
            'opportunity_title',
            'cover_letter',
            'cv',
            'supporting_document',
            'status',
            'applied_at',
            'updated_at',
            'decision_reason',
        ]

        read_only_fields = [
            'id',
            'opportunity_title',
            'status',
            'applied_at',
            'updated_at',
            'decision_reason',
        ]

    def validate_opportunity(self, opportunity):
        if opportunity.status != 'approved':
            raise serializers.ValidationError(
                "This opportunity is not currently available."
            )

        if opportunity.deadline and opportunity.deadline < timezone.localdate():
            raise serializers.ValidationError(
                "The application deadline has passed."
            )

        request = self.context.get('request')

        if request and Application.objects.filter(
            applicant=request.user,
            opportunity=opportunity
        ).exists():
            raise serializers.ValidationError(
                "You have already applied to this opportunity."
            )

        return opportunity


class ApplicationReviewSerializer(serializers.ModelSerializer):
    reviewer_email = serializers.EmailField(source='reviewer.email', read_only=True, default=None)

    class Meta:
        model = ApplicationReview
        fields = [
            'status',
            'eligibility_score',
            'skills_score',
            'motivation_score',
            'experience_score',
            'completeness_score',
            'review_notes',
            'decision_reason',
            'reviewer_email',
            'reviewed_at',
        ]


class PublisherApplicationSerializer(serializers.ModelSerializer):
    applicant_name = serializers.SerializerMethodField()
    applicant_email = serializers.EmailField(
        source='applicant.email',
        read_only=True,
    )
    opportunity_title = serializers.CharField(
        source='opportunity.title',
        read_only=True,
    )
    opportunity_eligibility = serializers.CharField(source='opportunity.eligibility', read_only=True)
    opportunity_required_qualifications = serializers.CharField(source='opportunity.required_qualifications', read_only=True)
    reviewed_by_email = serializers.EmailField(source='reviewed_by.email', read_only=True, default=None)
    review_history = ApplicationReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = [
            'id',
            'applicant_name',
            'applicant_email',
            'opportunity',
            'opportunity_title',
            'opportunity_eligibility',
            'opportunity_required_qualifications',
            'cover_letter',
            'cv',
            'supporting_document',
            'status',
            'applied_at',
            'updated_at',
            'eligibility_score',
            'skills_score',
            'motivation_score',
            'experience_score',
            'completeness_score',
            'review_notes',
            'decision_reason',
            'reviewed_at',
            'reviewed_by_email',
            'review_history',
            'eligibility_report',
            'eligibility_report_notes',
            'eligibility_passed',
            'eligibility_reviewed_at',
            'eligibility_reviewed_by',
        ]

    def get_applicant_name(self, obj):
        name = f"{obj.applicant.first_name} {obj.applicant.last_name}".strip()
        return name or obj.applicant.email


class SavedOpportunitySerializer(serializers.ModelSerializer):
    opportunity_title = serializers.CharField(
        source='opportunity.title',
        read_only=True,
    )

    class Meta:
        model = SavedOpportunity
        fields = [
            'id',
            'opportunity',
            'opportunity_title',
            'saved_at',
        ]

        read_only_fields = ['id', 'opportunity_title', 'saved_at']

    def validate(self, attrs):
        request = self.context.get('request')
        opportunity = attrs.get('opportunity')

        if opportunity.status != 'approved':
            raise serializers.ValidationError({
                'opportunity': 'Only approved opportunities can be saved.'
            })

        if request and SavedOpportunity.objects.filter(
            user=request.user,
            opportunity=opportunity
        ).exists():
            raise serializers.ValidationError({
                'opportunity': 'You have already saved this opportunity.'
            })

        return attrs


class AdminEligibilityReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = ['eligibility_report', 'eligibility_report_notes', 'eligibility_passed']

    def validate_eligibility_report(self, value):
        if not isinstance(value, dict) or not value:
            raise serializers.ValidationError('Complete the opportunity-specific eligibility checklist.')
        if not all(isinstance(item, bool) for item in value.values()):
            raise serializers.ValidationError('Each eligibility requirement must be marked met or not met.')
        return value


class ApplicationStatusSerializer(serializers.ModelSerializer):
    status = serializers.ChoiceField(
        choices=[
            ('under_review', 'Under Review'),
            ('shortlisted', 'Shortlisted'),
            ('additional_info_required', 'Additional information required'),
            ('rejected', 'Rejected'),
            ('accepted', 'Accepted'),
        ]
    )
    eligibility_score = serializers.IntegerField(min_value=0, max_value=25, required=False, allow_null=True)
    skills_score = serializers.IntegerField(min_value=0, max_value=25, required=False, allow_null=True)
    motivation_score = serializers.IntegerField(min_value=0, max_value=20, required=False, allow_null=True)
    experience_score = serializers.IntegerField(min_value=0, max_value=15, required=False, allow_null=True)
    completeness_score = serializers.IntegerField(min_value=0, max_value=15, required=False, allow_null=True)

    class Meta:
        model = Application
        fields = [
            'status',
            'eligibility_score',
            'skills_score',
            'motivation_score',
            'experience_score',
            'completeness_score',
            'review_notes',
            'decision_reason',
        ]

    def validate(self, attrs):
        if self.instance and attrs.get('status') in ['accepted', 'rejected', 'shortlisted'] and self.instance.eligibility_reviewed_at is None:
            raise serializers.ValidationError({'status': 'The administrator must complete the eligibility review before a publisher decision.'})
        status = attrs.get('status', self.instance.status if self.instance else None)
        if self.instance and status == 'accepted' and self.instance.eligibility_passed is not True:
            raise serializers.ValidationError({'status': 'The administrator has not confirmed that all eligibility requirements are met.'})
        reason = attrs.get('decision_reason', '').strip()
        if status in ['rejected', 'additional_info_required'] and not reason:
            raise serializers.ValidationError({
                'decision_reason': 'An applicant-facing explanation is required for this decision.'
            })
        return attrs

from rest_framework import serializers
from django.utils import timezone

from .models import Application, SavedOpportunity


class ApplicationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Application
        fields = [
            'id',
            'opportunity',
            'cover_letter',
            'cv',
            'supporting_document',
            'status',
            'applied_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'status',
            'applied_at',
            'updated_at',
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





class SavedOpportunitySerializer(serializers.ModelSerializer):

    class Meta:
        model = SavedOpportunity
        fields = [
            'id',
            'opportunity',
            'saved_at',
        ]

        read_only_fields = ['id', 'saved_at']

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

 
class ApplicationStatusSerializer(serializers.ModelSerializer):
    status = serializers.ChoiceField(
        choices=[
            ('under_review', 'Under Review'),
            ('shortlisted', 'Shortlisted'),
            ('rejected', 'Rejected'), 
            ('accepted', 'Accepted'),
        ]
    )

    class Meta:
        model = Application
        fields = ['status']
   
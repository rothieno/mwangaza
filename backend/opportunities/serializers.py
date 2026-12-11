from rest_framework import serializers
from .models import Opportunity


class OpportunitySerializer(serializers.ModelSerializer):
    publisher_name = serializers.CharField(
        source='publisher_user.get_full_name',
        read_only=True
    )

    organization_name = serializers.CharField(
        source='organization.name',
        read_only=True
    )

    class Meta:
        model = Opportunity
        fields = [
            'id',
            'title',
            'description',
            'category',
            'opportunity_type',
            'publisher_user',
            'publisher_name',
            'organization',
            'organization_name',
            'county',
            'is_remote',
            'eligibility',
            'application_url',
            'deadline',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'publisher_user',
            'status',
            'created_at',
            'updated_at',
        ]

    def validate(self, data):
        request = self.context.get('request')
        organization = data.get('organization')

        # Validate ownership when creating an opportunity
        if request and request.method == 'POST':
            if organization:
                if organization.verification_status != 'verified':
                    raise serializers.ValidationError(
                        "Only verified organizations can publish opportunities."
                    )

                membership = organization.memberships.filter(
                    user=request.user,
                    status='active',
                    role__in=['owner', 'editor', 'publisher']
                ).exists()

                if not membership:
                    raise serializers.ValidationError(
                        "You must be an active member of this organization to publish."
                    )

            elif not request.user.is_staff:
                from organizations.models import IndividualPublisherProfile

                profile = IndividualPublisherProfile.objects.filter(
                    user=request.user,
                    verification_status='verified'
                ).exists()

                if not profile:
                    raise serializers.ValidationError(
                        "You need a verified individual publisher profile to publish."
                    )

        # Prevent changing the publisher after creation
        if request and request.method in ['PUT', 'PATCH'] and self.instance:
            if (
                'organization' in data
                and data['organization'] != self.instance.organization
            ):
                raise serializers.ValidationError({
                    'organization': (
                        'The publisher organization cannot be changed '
                        'after publication.'
                    )
                })

        return data
    
    def create(self, validated_data):
        request = self.context.get('request')

        if validated_data.get('organization'):
            validated_data['publisher_user'] = None
        else:
            validated_data['publisher_user'] = request.user

        return super().create(validated_data)
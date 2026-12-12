from rest_framework import serializers

from .models import (
    IndividualPublisherProfile,
    Organization,
    OrganizationMembership,
)


class OrganizationSerializer(serializers.ModelSerializer):
    def validate_verification_document(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Supporting documents must be 5 MB or smaller.')
        if not value.name.lower().endswith(('.pdf', '.jpg', '.jpeg', '.png')):
            raise serializers.ValidationError('Use PDF, JPG, or PNG for verification documents.')
        return value

    def validate_logo(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Organization logos must be 5 MB or smaller.')
        if not value.name.lower().endswith(('.jpg', '.jpeg', '.png')):
            raise serializers.ValidationError('Use JPG or PNG for the organization logo.')
        return value
    class Meta:
        model = Organization
        fields = [
            'id',
            'name',
            'registration_number',
            'organization_type',
            'description',
            'physical_address',
            'email',
            'phone',
            'website',
            'county',
            'logo',
            'verification_document',
            'verification_status',
            'verification_feedback',
            'verified_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'verification_status',
            'verification_feedback',
            'verified_at',
            'created_at',
            'updated_at',
        ]


class IndividualPublisherProfileSerializer(serializers.ModelSerializer):
    def validate_verification_document(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Supporting documents must be 5 MB or smaller.')
        if not value.name.lower().endswith(('.pdf', '.jpg', '.jpeg', '.png')):
            raise serializers.ValidationError('Use PDF, JPG, or PNG for verification documents.')
        return value
    class Meta:
        model = IndividualPublisherProfile
        fields = [
            'id',
            'professional_title',
            'full_name',
            'phone',
            'professional_background',
            'occupation',
            'publishing_reason',
            'biography',
            'county',
            'verification_document',
            'verification_status',
            'verification_feedback',
            'verified_at',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'verification_status',
            'verification_feedback',
            'verified_at',
            'created_at',
        ]


class OrganizationMembershipSerializer(serializers.ModelSerializer):
    def validate_role(self, value):
        if value == 'owner':
            raise serializers.ValidationError(
                'Owner privileges cannot be assigned through member invitations.'
            )
        return value

    class Meta:
        model = OrganizationMembership
        fields = [
            'id',
            'organization',
            'user',
            'role',
            'status',
            'joined_at',
        ]
        read_only_fields = ['id', 'status', 'joined_at']

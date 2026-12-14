from rest_framework import serializers
from accounts.models import User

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
    user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        required=False,
        write_only=True,
    )
    user_email = serializers.EmailField(write_only=True, required=False)
    user_email_display = serializers.EmailField(source='user.email', read_only=True)
    member_name = serializers.SerializerMethodField()

    class Meta:
        model = OrganizationMembership
        fields = [
            'id', 'organization', 'user', 'user_email', 'user_email_display',
            'member_name', 'role', 'status', 'joined_at',
        ]
        read_only_fields = ['id', 'joined_at', 'user_email_display', 'member_name']
        validators = []

    def get_member_name(self, obj):
        full_name = obj.user.get_full_name().strip()
        return full_name or obj.user.email

    def validate(self, attrs):
        user = attrs.get('user')
        email = attrs.pop('user_email', None)
        if user and email:
            raise serializers.ValidationError(
                'Provide either a member account ID or an email address, not both.'
            )
        if email:
            try:
                user = User.objects.get(email__iexact=email.strip())
            except User.DoesNotExist:
                raise serializers.ValidationError({
                    'user_email': 'No Mwangaza account exists with this email. Ask the person to register first.'
                })
            attrs['user'] = user

        target_user = user or (self.instance.user if self.instance else None)
        organization = attrs.get('organization') or (
            self.instance.organization if self.instance else None
        )
        if target_user is None and self.instance is None:
            raise serializers.ValidationError({
                'user_email': 'Enter the email address of an existing Mwangaza account.'
            })

        request = self.context.get('request')
        if request and target_user and target_user.pk == request.user.pk:
            raise serializers.ValidationError({
                'user_email': 'You are already an organization member.'
            })
        if attrs.get('role') == 'owner':
            raise serializers.ValidationError({
                'role': 'Owner privileges cannot be assigned through member invitations.'
            })
        if organization and target_user:
            duplicates = OrganizationMembership.objects.filter(
                organization=organization,
                user=target_user,
            )
            if self.instance:
                duplicates = duplicates.exclude(pk=self.instance.pk)
            if duplicates.exists():
                raise serializers.ValidationError({
                    'user_email': 'This account already has a membership in the organization.'
                })
        return attrs

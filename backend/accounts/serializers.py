from rest_framework import serializers
from .models import User, YouthProfile

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
        min_length=8,
    )
    role = serializers.ChoiceField(
        choices=[
            ('youth', 'Youth'),
            ('organization', 'Organization'),
            ('individual', 'Individual Publisher'),
        ],
        default='youth',
    )

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'email',
            'password',
            'role',
        ]

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            role=validated_data.get('role', 'youth'),
        )
        return user


class YouthProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = YouthProfile
        fields = [
            'id',
            'county',
            'profile_photo',
            'education_level',
            'institution',
            'biography',
            'skills',
            'experience',
            'cv',
            'career_interests',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]

    
    


from .models import YouthDocument


class YouthDocumentSerializer(serializers.ModelSerializer):
    file_url = serializers.FileField(source='file', read_only=True)

    class Meta:
        model = YouthDocument
        fields = ['id', 'document_type', 'title', 'file', 'file_url', 'uploaded_at']
        read_only_fields = ['id', 'file_url', 'uploaded_at']

    def validate_file(self, value):
        allowed = {'.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'}
        import os
        extension = os.path.splitext(value.name)[1].lower()
        if extension not in allowed:
            raise serializers.ValidationError('Upload a PDF, Word document, JPG or PNG file.')
        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError('Each document must be 10 MB or smaller.')
        return value

from rest_framework import serializers
from .models import User
from .models import DriverVerification



class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    username = serializers.CharField(
        validators=[]
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'phone',
            'password',
        ]

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "A user with that username already exists."
            )
        return value

    def create(self, validated_data):
        password = validated_data.pop('password')

        user = User.objects.create_user(
            password=password,
            **validated_data
        )

        return user


from django.contrib.auth import authenticate
from rest_framework import serializers


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')

        user = authenticate(
            request=self.context.get('request'),
            username=username,
            password=password
        )

        if not user:
            raise serializers.ValidationError(
                'Invalid username or password.'
            )

        if not user.is_active:
            raise serializers.ValidationError(
                'This account is inactive.'
            )

        attrs['user'] = user
        return attrs


class DriverVerificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = DriverVerification
        fields = [
            'id',
            'driver',
            'driving_license',
            'vehicle_number',
            'vehicle_model',
            'vehicle_type',
            'status',
            'admin_remarks',
            'submitted_at',
        ]

        read_only_fields = [
            'id',
            'driver',
            'status',
            'admin_remarks',
            'submitted_at',
        ]
from rest_framework import serializers
from .models import Shipment, ShipmentLog, User

from django.contrib.auth.hashers import make_password




class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'password']
        extra_kwargs = {
            'password': {'write_only': True}  # Hides password from GET requests
        }

    def create(self, validated_data):
        # Hash the password so it's not saved as plain text
        validated_data['password'] = make_password(validated_data['password'])
        return super(UserSerializer, self).create(validated_data)


class CustomerRegisterSerializer(serializers.ModelSerializer):
    """Serializer for public customer self-registration with OTP flow."""
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password']
        extra_kwargs = {
            'password': {'write_only': True, 'min_length': 6},
        }

    def validate_username(self, value):
        # Block if an ACTIVE (verified) user already has this username
        if User.objects.filter(username=value, is_active=True).exists():
            raise serializers.ValidationError("Username already taken.")
        return value

    def validate_email(self, value):
        if not value:
            raise serializers.ValidationError("Email is required.")
        # Block if an ACTIVE (verified) user already has this email
        if User.objects.filter(email=value, is_active=True).exists():
            raise serializers.ValidationError("Email already registered.")
        return value

    def create(self, validated_data):
        # Force the role to 'customer' for all public sign-ups
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            role='customer',
        )
        # Inactive until OTP is verified
        user.is_active = False
        user.save()
        return user

# core/serializers.py



class ShipmentLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShipmentLog
        fields = ['id', 'status', 'location', 'updated_at']



class ShipmentSerializer(serializers.ModelSerializer):
    # This keeps your Shipment Logs visible in the shipment details
    # Note: If you haven't renamed the related_name in your Log model, 
    # 'shipmentlog_set' is the correct default.
    logs = ShipmentLogSerializer(source='shipmentlog_set', many=True, read_only=True)

    # Optional: Shows the name of the user instead of just the ID number
    sender_username = serializers.ReadOnlyField(source='sender.username')
    receiver_username = serializers.ReadOnlyField(source='receiver.username')

    class Meta:
        model = Shipment
        fields = [
            'id', 
            'tracking_number', 
            'description',      # Replaced item_name
            'weight',           # New field
            'status',           # Replaced current_status
            'sender', 
            'sender_username',
            'receiver', 
            'receiver_username',
            'source_address',   # New field (with the "Main Hub" default)
            'delivery_address', # New field
            'estimated_delivery', 
            'updated_at',
            'logs'
        ]




from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

class CustomerRegisterSerializer(serializers.Serializer):
    # We define the fields manually to stop the "AttributeError"
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    first_name = serializers.CharField(required=False, allow_blank=True)
    last_name = serializers.CharField(required=False, allow_blank=True)

    def create(self, validated_data):
        # This bypasses all the automated "model_meta" logic that is crashing
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', '')
        )
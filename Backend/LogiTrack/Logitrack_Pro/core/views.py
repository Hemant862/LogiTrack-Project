from rest_framework import viewsets, permissions, status  # Remove the 'from...import IsAuthenticated' line
from rest_framework.decorators import action
from rest_framework.response import Response
from .analytics import generate_delivery_report
from django.shortcuts import render
from .models import Shipment, ShipmentLog,User
from .serializers import ShipmentSerializer, ShipmentLogSerializer ,UserSerializer, CustomerRegisterSerializer,CustomerRegisterSerializer
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.contrib.auth import get_user_model
import random
from django.core.cache import cache
from django.core.mail import send_mail




User = get_user_model() # This prevents NameError: User is not defined

class ShipmentViewSet(viewsets.ModelViewSet):
    serializer_class = ShipmentSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    lookup_field = 'tracking_number'

    def get_queryset(self):
        """
        Logic: Admins/Dispatchers see all truck parts. 
        Customers ONLY see parts being sent to them.
        """
        user = self.request.user
        if user.role in ['admin', 'dispatcher']:
            return Shipment.objects.all().order_by('-updated_at')
        return Shipment.objects.filter(receiver=user).order_by('-updated_at')

    def perform_create(self, serializer):
        """
        Logic: Automatically assign the staff member who 
        is logged in as the 'sender'.
        """
        serializer.save(sender=self.request.user)

    @action(detail=False, methods=['get'], url_path='export_report')
    def export_report(self, request):
        """
        Preserved logic for generating delivery reports.
        """
        # Logic tip: You might want to filter the report based on the user too!
        report_url_path = generate_delivery_report()
        if report_url_path:
            return Response({"report_url": f"/media/{report_url_path}"})
        return Response(
            {"error": "No shipment data available to generate report"}, 
            status=status.HTTP_400_BAD_REQUEST
        )

# Create your views here.
class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    authentication_classes = [JWTAuthentication]

    def get_permissions(self):
        if self.action in ['register', 'verify_otp']:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    
    @action(detail=False, methods=['post'], permission_classes=[permissions.AllowAny], authentication_classes=[])
    def register(self, request):
        username = request.data.get('username')
        email = request.data.get('email')

        # 1. Clean up unverified users so the user can retry with the same info
        if username:
            User.objects.filter(username=username, is_active=False).delete()
        if email:
            User.objects.filter(email=email, is_active=False).delete()

        # 2. Block if an ACTIVE account already exists
        if User.objects.filter(username=username, is_active=True).exists():
            return Response({"error": "Username already taken"}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email=email, is_active=True).exists():
            return Response({"error": "Email already registered"}, status=status.HTTP_400_BAD_REQUEST)

        serializer = CustomerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            user.is_active = False # Keep inactive until OTP verified
            user.save()

            # 3. Generate OTP and store in cache
            otp = str(random.randint(100000, 999999))
            cache.set(f'otp_{user.id}', otp, timeout=300)

            # 4. Attempt to send Email (Wrapped in try/except)
            try:
                from django.core.mail import send_mail
                send_mail(
                    subject='Your LogiTrack Pro OTP',
                    message=f'Your verification code is: {otp}\nValid for 5 minutes.',
                    from_email=None, 
                    recipient_list=[email],
                    fail_silently=False,
                )
                print(f"SUCCESS: Email sent to {email}")
            except Exception as e:
                # If email fails (no internet/wrong settings), we don't crash
                print(f"EMAIL ERROR: {e}")
            
            # 5. Always print to terminal as a backup
            print("\n" + "="*30)
            print(f"DEBUG OTP FOR {email}: {otp}")
            print("="*30 + "\n")

            return Response({"user_id": user.id}, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def verify_otp(self, request):
        user_id = request.data.get('user_id')
        otp_received = request.data.get('otp')

        if not user_id or not otp_received:
            return Response(
                {"error": "user_id and otp are required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        stored_otp = cache.get(f'otp_{user_id}')

        if stored_otp and str(stored_otp) == str(otp_received):
            try:
                user = User.objects.get(id=user_id)
                user.is_active = True
                user.save()

                cache.delete(f'otp_{user_id}')
                return Response(
                    {"message": "Account verified and activated!"},
                    status=status.HTTP_200_OK
                )
            except User.DoesNotExist:
                return Response(
                    {"error": "User not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

        return Response(
            {"error": "Invalid or expired OTP"},
            status=status.HTTP_400_BAD_REQUEST
        )
'''
   @action(detail=False, methods=['post'])
    def register(self, request):
        """
        Public endpoint for customer signup.
        URL: /api/user/register/
        """
        serializer = CustomerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            # 1. Save user but set as inactive
            user = serializer.save()
            user.is_active = False
            user.save()

            # 2. Generate 6-digit OTP
            otp = str(random.randint(100000, 999999))
            
            # 3. Store OTP in cache for 5 minutes (300 seconds)
            cache.set(f"otp_{user.id}", otp, timeout=300)

            # 4. Send Email
            try:
                send_mail(
                    subject='LogiTrack Pro Verification Code',
                    message=f'Your verification code is: {otp}. It expires in 5 minutes.',
                    from_email='noreply@logitrack.com',
                    recipient_list=[user.email],
                    fail_silently=False,
                )
                return Response({
                    "message": "OTP sent to your email!",
                    "user_id": user.id  # Frontend will need this for verification
                }, status=status.HTTP_201_CREATED)
            except Exception as e:
                return Response({"error": "Failed to send email OTP."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
/'''
   
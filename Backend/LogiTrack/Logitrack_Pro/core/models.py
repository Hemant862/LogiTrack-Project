from django.db import models
from django.contrib.auth.models import AbstractUser
from django.db.models.signals import post_save
from django.dispatch import receiver
import uuid
from django.conf import settings




# 1. Custom User for Industrial Roles
class User(AbstractUser):
    ROLE_CHOICES = (
        ('admin', 'Admin'),
        ('dispatcher', 'Dispatcher'),
        ('customer', 'Customer'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='customer')

    # Quick helper properties for permissions
    @property
    def is_admin(self):
        return self.role == 'admin'

    @property
    def is_dispatcher(self):
        return self.role == 'dispatcher'

    @property
    def is_customer(self):
        return self.role == 'customer'



# 2. The Shipment Model
class Shipment(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('in_transit', 'In Transit'),
        ('out_for_delivery', 'Out for Delivery'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
    )

    # Automatically generate a professional tracking ID (e.g., LT-ABC1234)
    tracking_number = models.CharField(max_length=50, unique=True, editable=False)
    
    # LINKS TO YOUR CUSTOM USER
   # Change 'on_row_delete' to 'on_delete'
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='sent_shipments'
    )
    
    receiver = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='received_shipments'
    )

    description = models.TextField(help_text="Details of truck spare parts")
    weight = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    estimated_delivery = models.DateField(null=True, blank=True, help_text="Format: YYYY-MM-DD")
    delivery_address = models.TextField(help_text="Full destination address")
    source_address = models.TextField(default="LogiTrack Main Hub, Plot 12, Chakan MIDC, Pune, MH - 410501",
                                      help_text="Pickup or Origin address")  

    def save(self, *args, **kwargs):
        if not self.tracking_number:
            # Generate a unique ID if it doesn't exist
            self.tracking_number = f"LT-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.tracking_number} - {self.status}"


# 3. Shipment Logs (The Audit Trail - Very Industrial)
class ShipmentLog(models.Model):
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE)
    # Changed from current_status to status to match your Shipment model
    status = models.CharField(max_length=20) 
    location = models.CharField(max_length=255, blank=True)
    updated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.shipment.tracking_number} - {self.status}"
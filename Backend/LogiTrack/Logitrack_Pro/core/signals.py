from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Shipment, ShipmentLog


@receiver(post_save, sender=Shipment)
def create_shipment_log(sender, instance, created, **kwargs):
    if created:
        # Log the initial creation
        ShipmentLog.objects.create(shipment=instance, status=instance.status, location=instance.source_address)
    else:
        # Only log if the status was changed in this save
        # We check if the most recent log matches the current status
        last_log = ShipmentLog.objects.filter(shipment=instance).order_by('-updated_at').first()
        if last_log and last_log.status != instance.status:
            ShipmentLog.objects.create(shipment=instance, status=instance.status, location="In Transit")




'''
@receiver(post_save, sender=Shipment)
def create_shipment_log(sender, instance, created, **kwargs):
    # This triggers every time a Shipment is created or updated
    ShipmentLog.objects.create(
        shipment=instance,
        # ✅ FIXED: Use 'status' instead of 'current_status'
        status=instance.status, 
        # You can also pull the delivery_address as a default location for now
        location=instance.source_address if created else "In Transit"
    )

'''


















# from django.db.models.signals import post_save
# from django.dispatch import receiver
# from django.utils import timezone
# from datetime import timedelta
# from .models import Shipment, ShipmentLog

# @receiver(post_save, sender=Shipment)
# def create_shipment_log(sender, instance, created, **kwargs):
#     # 1. 5-Second Cooldown (Prevents API Double-Click Spam)
#     time_threshold = timezone.now() - timedelta(seconds=5)
    
#     recent_duplicate = ShipmentLog.objects.filter(
#         shipment=instance,
#         status_changed_to=instance.current_status,
#         timestamp__gte=time_threshold
#     ).exists()

#     # 2. Only proceed if we haven't just created this exact log
#     if not recent_duplicate:
#         # Check if the status is actually different from the last record
#         last_log = ShipmentLog.objects.filter(shipment=instance).order_by('-id').first()
        
#         if not last_log or last_log.status_changed_to != instance.current_status:
#             # ✅ Only using fields that EXIST in your models.py
#             ShipmentLog.objects.create(
#                 shipment=instance,
#                 status_changed_to=instance.current_status
#             )
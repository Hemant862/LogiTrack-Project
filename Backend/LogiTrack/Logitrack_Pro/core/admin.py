from django.contrib import admin
from .models import User, Shipment, ShipmentLog

admin.site.register(User)
admin.site.register(Shipment)
admin.site.register(ShipmentLog)

# Register your models here.

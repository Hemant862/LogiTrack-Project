import pandas as pd
from .models import Shipment
import os
from django.conf import settings


# core/analytics.py
import pandas as pd
from .models import Shipment
import os
from django.conf import settings

def generate_delivery_report():
    # 1. Fetch data from MySQL
    shipments = Shipment.objects.all().values(
        'tracking_number', 'item_name', 'current_status', 'created_at', 'updated_at'
    )
    
    if not shipments.exists():
        return None

    # 2. Load into Pandas DataFrame
    df = pd.DataFrame(list(shipments))

    # 3. Clean and Calculate Data
    # Convert timezone-aware datetimes to naive for Excel compatibility
    df['created_at'] = pd.to_datetime(df['created_at']).dt.tz_localize(None)
    df['updated_at'] = pd.to_datetime(df['updated_at']).dt.tz_localize(None)

    # Calculate Lead Time (Days taken for delivery)
    df['lead_time_days'] = (df['updated_at'] - df['created_at']).dt.days

    # 4. Create the File Path
    media_path = os.path.join(settings.MEDIA_ROOT, "reports")
    if not os.path.exists(media_path):
        os.makedirs(media_path)
    
    file_name = "shipment_performance_report.xlsx"
    full_path = os.path.join(media_path, file_name)

    # 5. Export to Excel
    # We use openpyxl as the engine (installed in Day 1)
    df.to_excel(full_path, index=False, sheet_name='Logistics Performance')
    
    return f"reports/{file_name}"
import os
import MySQLdb
from dotenv import load_dotenv
from pathlib import Path

# Load your AWS credentials from .env
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(os.path.join(BASE_DIR, ".env"))

try:
    # Connect to the AWS RDS Server (using the 'mysql' default db)
    conn = MySQLdb.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        passwd=os.getenv("DB_PASSWORD"),
        port=int(os.getenv("DB_PORT")),
        db="mysql" 
    )
    
    cursor = conn.cursor()
    # Create the database
    cursor.execute("CREATE DATABASE IF NOT EXISTS logitrack_db;")
    print("🚀 Success! 'logitrack_db' has been created on AWS.")
    
    # Verify
    cursor.execute("SHOW DATABASES;")
    all_dbs = cursor.fetchall()
    print("Available Databases:", [db[0] for db in all_dbs])
    
    conn.close()

except Exception as e:
    print(f"❌ Connection Failed: {e}")
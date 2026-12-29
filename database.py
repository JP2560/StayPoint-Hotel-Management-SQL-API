import mysql.connector
from dotenv import load_dotenv
import os

load_dotenv()

def get_connection():

    connection = mysql.connector.connect(
        host=os.getenv("MYSQLHOST") or os.getenv("DB_HOST"),
        port=int(os.getenv("MYSQLPORT") or os.getenv("DB_PORT", 3306)),
        user=os.getenv("MYSQLUSER") or os.getenv("DB_USER"),
        password=os.getenv("MYSQLPASSWORD") or os.getenv("DB_PASSWORD"),
        database=os.getenv("MYSQLDATABASE") or os.getenv("DB_NAME")
    )

    return connection
import mysql.connector
from dotenv import load_dotenv
import os

load_dotenv()

def get_connection():

    db_name = os.getenv("MYSQLDATABASE") or os.getenv("DB_NAME")
    db_host = os.getenv("MYSQLHOST") or os.getenv("DB_HOST")
    db_port = os.getenv("MYSQLPORT") or os.getenv("DB_PORT", 3306)

    print("DATABASE CHECK:", repr(db_name))
    print("HOST CHECK:", repr(db_host))
    print("PORT CHECK:", repr(db_port))

    connection = mysql.connector.connect(
        host=db_host,
        port=int(db_port),
        user=os.getenv("MYSQLUSER") or os.getenv("DB_USER"),
        password=os.getenv("MYSQLPASSWORD") or os.getenv("DB_PASSWORD"),
        database=db_name
    )

    return connection
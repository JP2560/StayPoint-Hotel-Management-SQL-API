from fastapi import FastAPI, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware
from database import get_connection
import mysql.connector
from fastapi import FastAPI
from database import get_connection

from datetime import date
from pydantic import BaseModel, Field
from auth import hash_password, verify_password, create_access_token
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)


app = FastAPI()

security = HTTPBearer()

def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    username = verify_access_token(token)

    if not username:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT USERNAME
            FROM admin_users
            WHERE USERNAME = %s AND IS_ACTIVE = TRUE
            """,
            (username,)
        )

        admin = cursor.fetchone()

        if not admin:
            raise HTTPException(
                status_code=401,
                detail="Admin account not found or inactive"
            )

        return admin

    finally:
        cursor.close()
        connection.close()

@app.get("/admin/profile")
def admin_profile(
    current_admin: dict = Depends(get_current_admin)
):
    return {
        "message": "Authenticated successfully",
        "username": current_admin["USERNAME"]
    }

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://staypoint-hotel-management-sql-api.pages.dev"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class HotelCreate(BaseModel):
    HOTEL_ID: str = Field(min_length=1, max_length=20)

    HOTEL_NAME: str = Field(min_length=2, max_length=100)

    CITY: str = Field(min_length=2, max_length=50)

    STAR_RATING: int = Field(ge=1, le=5)

    TOTAL_ROOMS: int = Field(gt=0)

    OPENED_DATE: date

class HotelResponse(BaseModel):
    message: str
    hotel_id: str

class HotelData(BaseModel):
    HOTEL_ID: str
    HOTEL_NAME: str
    CITY: str
    STAR_RATING: int
    TOTAL_ROOMS: int
    OPENED_DATE: date

class HotelListResponse(BaseModel):
    count: int
    hotels: list[HotelData]

class AdminCreate(BaseModel):
    username: str
    password: str

class AdminLogin(BaseModel):
    username: str
    password: str

@app.post("/admin/register", dependencies=[Depends(get_current_admin)])
def register_admin(admin: AdminCreate):

    connection = get_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            "SELECT ADMIN_ID FROM admin_users WHERE USERNAME = %s",
            (admin.username,)
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="Username already exists"
            )

        hashed_password = hash_password(admin.password)

        cursor.execute(
            """
            INSERT INTO admin_users (USERNAME, PASSWORD_HASH)
            VALUES (%s, %s)
            """,
            (admin.username, hashed_password)
        )

        connection.commit()

        return {"message": "Admin registered successfully"}

    finally:
        cursor.close()
        connection.close()

@app.post("/admin/login")
def login_admin(admin: AdminLogin):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT USERNAME, PASSWORD_HASH, IS_ACTIVE
            FROM admin_users
            WHERE USERNAME = %s
            """,
            (admin.username,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="Invalid username or password"
            )

        if not user["IS_ACTIVE"]:
            raise HTTPException(
                status_code=403,
                detail="Admin account is inactive"
            )

        if not verify_password(
            admin.password,
            user["PASSWORD_HASH"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid username or password"
            )

        token = create_access_token(user["USERNAME"])

        return {
            "message": "Login successful",
            "access_token": token,
            "token_type": "bearer"
        }

    finally:
        cursor.close()
        connection.close()

@app.get("/")
def home():
    return {"message": "Welcome to StayPoint API"}

@app.get("/test-db")
def test_database():

    try:
        connection = get_connection()

        if connection.is_connected():
            connection.close()

            return {
                "status": "success",
                "message": "MySQL database connected successfully!"
            }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }

@app.get("/hotels", dependencies=[Depends(get_current_admin)])
def get_hotels():

    connection = None
    cursor = None

    try:
        connection = get_connection()

        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM hotels")

        hotels = cursor.fetchall()

        return jsonable_encoder({
            "count": len(hotels),
            "hotels": hotels
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch hotel records"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/rooms", dependencies=[Depends(get_current_admin)])
def get_rooms():

    connection = None
    cursor = None

    try:
        connection = get_connection()

        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM rooms")

        rooms = cursor.fetchall()

        return jsonable_encoder({
            "count": len(rooms),
            "rooms": rooms
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch room records"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/guests", dependencies=[Depends(get_current_admin)])
def get_guests():

    connection = None
    cursor = None

    try:
        connection = get_connection()

        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM guests")

        guests = cursor.fetchall()

        return jsonable_encoder({
            "count": len(guests),
            "guests": guests
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch guest records"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/stays", dependencies=[Depends(get_current_admin)])
def get_stays():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM stays")

        stays = cursor.fetchall()

        return jsonable_encoder({
            "count": len(stays),
            "stays": stays
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch stay records"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
@app.get("/staff", dependencies=[Depends(get_current_admin)])
def get_staff():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM staff")

        staff = cursor.fetchall()

        return jsonable_encoder({
            "count": len(staff),
            "staff": staff
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch staff records"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/booking-details", dependencies=[Depends(get_current_admin)])
def get_booking_details():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                b.BOOKING_ID,
                b.BOOKING_DATE,
                b.BOOKING_CHANNEL,
                b.ROOM_TYPE_REQUESTED,
                b.NIGHTS_BOOKED,
                b.TOTAL_AMOUNT,
                g.GUEST_ID,
                g.GUEST_NAME,
                g.CITY AS GUEST_CITY,
                h.HOTEL_ID,
                h.HOTEL_NAME,
                h.CITY AS HOTEL_CITY
            FROM bookings b
            LEFT JOIN guests g
                ON b.GUEST_ID = g.GUEST_ID
            LEFT JOIN hotels h
                ON b.HOTEL_ID = h.HOTEL_ID
        """

        cursor.execute(query)
        results = cursor.fetchall()

        return jsonable_encoder({
            "count": len(results),
            "booking_details": results
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch booking details"
        )

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()

@app.get("/booking-details/{booking_id}", dependencies=[Depends(get_current_admin)])
def get_booking_by_id(booking_id: str):

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                b.BOOKING_ID,
                b.BOOKING_DATE,
                b.BOOKING_CHANNEL,
                b.ROOM_TYPE_REQUESTED,
                b.NIGHTS_BOOKED,
                b.TOTAL_AMOUNT,
                g.GUEST_ID,
                g.GUEST_NAME,
                g.CITY AS GUEST_CITY,
                h.HOTEL_ID,
                h.HOTEL_NAME,
                h.CITY AS HOTEL_CITY
            FROM bookings b
            LEFT JOIN guests g
                ON b.GUEST_ID = g.GUEST_ID
            LEFT JOIN hotels h
                ON b.HOTEL_ID = h.HOTEL_ID
            WHERE b.BOOKING_ID = %s
        """

        cursor.execute(query, (booking_id,))
        result = cursor.fetchone()

        if not result:
            raise HTTPException(
                status_code=404,
                detail="Booking not found"
            )

        return jsonable_encoder(result)

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch booking details"
        )

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()

@app.get("/filter-bookings", dependencies=[Depends(get_current_admin)])
def filter_bookings(
    hotel_id: str | None = None,
    booking_channel: str | None = None,
    min_amount: float | None = None
):

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = "SELECT * FROM bookings WHERE 1=1"

        params = []

        if hotel_id:
            query += " AND HOTEL_ID = %s"
            params.append(hotel_id)

        if booking_channel:
            query += " AND BOOKING_CHANNEL = %s"
            params.append(booking_channel)

        if min_amount is not None:
            query += " AND TOTAL_AMOUNT >= %s"
            params.append(min_amount)

        cursor.execute(query, tuple(params))

        results = cursor.fetchall()

        return jsonable_encoder({
            "count": len(results),
            "bookings": results
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to filter bookings"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/hotel-revenue", dependencies=[Depends(get_current_admin)])
def get_hotel_revenue():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                h.HOTEL_ID,
                h.HOTEL_NAME,
                h.CITY,
                COUNT(b.BOOKING_ID) AS TOTAL_BOOKINGS,
                SUM(b.TOTAL_AMOUNT) AS TOTAL_REVENUE,
                AVG(b.TOTAL_AMOUNT) AS AVG_BOOKING_AMOUNT

            FROM hotels h

            LEFT JOIN bookings b
                ON h.HOTEL_ID = b.HOTEL_ID

            GROUP BY
                h.HOTEL_ID,
                h.HOTEL_NAME,
                h.CITY

            ORDER BY TOTAL_REVENUE DESC
        """

        cursor.execute(query)
        results = cursor.fetchall()

        return jsonable_encoder({
            "count": len(results),
            "hotel_revenue": results
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch hotel revenue"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
@app.get("/booking-summary", dependencies=[Depends(get_current_admin)])
def get_booking_summary():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                COUNT(*) AS TOTAL_BOOKINGS,
                SUM(TOTAL_AMOUNT) AS TOTAL_REVENUE,
                AVG(TOTAL_AMOUNT) AS AVG_BOOKING_AMOUNT,
                MIN(TOTAL_AMOUNT) AS MIN_BOOKING_AMOUNT,
                MAX(TOTAL_AMOUNT) AS MAX_BOOKING_AMOUNT
            FROM bookings
        """

        cursor.execute(query)
        result = cursor.fetchone()

        return jsonable_encoder(result)

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch booking summary"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/booking-channel-summary", dependencies=[Depends(get_current_admin)])
def get_booking_channel_summary():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                BOOKING_CHANNEL,
                COUNT(*) AS TOTAL_BOOKINGS,
                SUM(TOTAL_AMOUNT) AS TOTAL_REVENUE,
                AVG(TOTAL_AMOUNT) AS AVG_BOOKING_AMOUNT

            FROM bookings

            GROUP BY BOOKING_CHANNEL

            ORDER BY TOTAL_REVENUE DESC
        """

        cursor.execute(query)
        results = cursor.fetchall()

        return jsonable_encoder({
            "count": len(results),
            "channel_summary": results
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch booking channel summary"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
@app.get("/stay-summary", dependencies=[Depends(get_current_admin)])
def get_stay_summary():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                STATUS_,
                COUNT(*) AS TOTAL_STAYS,
                AVG(NIGHTS_STAYED) AS AVG_NIGHTS
            FROM stays
            GROUP BY STATUS_
            ORDER BY TOTAL_STAYS DESC
        """

        cursor.execute(query)
        results = cursor.fetchall()

        return jsonable_encoder({
            "count": len(results),
            "stay_summary": results
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch stay summary"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.get("/bookings", dependencies=[Depends(get_current_admin)])
def get_bookings(
    page: int = 1,
    limit: int = 10
):

    connection = None
    cursor = None

    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Invalid page or limit"
        )

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        offset = (page - 1) * limit

        query = """
            SELECT *
            FROM bookings
            ORDER BY BOOKING_ID
            LIMIT %s OFFSET %s
        """

        cursor.execute(query, (limit, offset))
        results = cursor.fetchall()

        return jsonable_encoder({
            "page": page,
            "limit": limit,
            "count": len(results),
            "bookings": results
        })

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to fetch bookings"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.post(
    "/hotels",
    status_code=201,
    response_model=HotelResponse
)
def create_hotel(hotel: HotelCreate):

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO hotels (
                HOTEL_ID,
                HOTEL_NAME,
                CITY,
                STAR_RATING,
                TOTAL_ROOMS,
                OPENED_DATE
            )
            VALUES (%s, %s, %s, %s, %s, %s)
        """

        values = (
            hotel.HOTEL_ID,
            hotel.HOTEL_NAME,
            hotel.CITY,
            hotel.STAR_RATING,
            hotel.TOTAL_ROOMS,
            hotel.OPENED_DATE
        )

        cursor.execute(query, values)
        connection.commit()

        return {
            "message": "Hotel created successfully",
            "hotel_id": hotel.HOTEL_ID
        }

    except mysql.connector.IntegrityError:
        raise HTTPException(
            status_code=400,
            detail="Hotel ID already exists or violates a database constraint"
        )

    except mysql.connector.Error as e: 
       raise HTTPException(
        status_code=500,
        detail="Unable to create hotel"
    )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.put("/hotels/{hotel_id}")
def update_hotel(hotel_id: str, hotel: HotelCreate):

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        # Step 1: Check whether hotel exists
        cursor.execute(
            "SELECT HOTEL_ID FROM hotels WHERE HOTEL_ID = %s",
            (hotel_id,)
        )

        existing_hotel = cursor.fetchone()

        if not existing_hotel:
            raise HTTPException(
                status_code=404,
                detail="Hotel not found"
            )

        # Step 2: Update hotel details
        query = """
            UPDATE hotels
            SET
                HOTEL_NAME = %s,
                CITY = %s,
                STAR_RATING = %s,
                TOTAL_ROOMS = %s,
                OPENED_DATE = %s
            WHERE HOTEL_ID = %s
        """

        values = (
            hotel.HOTEL_NAME,
            hotel.CITY,
            hotel.STAR_RATING,
            hotel.TOTAL_ROOMS,
            hotel.OPENED_DATE,
            hotel_id
        )

        cursor.execute(query, values)
        connection.commit()

        return {
            "message": "Hotel updated successfully",
            "hotel_id": hotel_id
        }

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to update hotel"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()

@app.delete(
    "/hotels/{hotel_id}",
    dependencies=[Depends(get_current_admin)]
)
def delete_hotel(hotel_id: str):

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        # Check whether the hotel exists
        cursor.execute(
            "SELECT HOTEL_ID FROM hotels WHERE HOTEL_ID = %s",
            (hotel_id,)
        )

        hotel = cursor.fetchone()

        if not hotel:
            raise HTTPException(
                status_code=404,
                detail="Hotel not found"
            )

        # Delete the hotel
        query = "DELETE FROM hotels WHERE HOTEL_ID = %s"

        cursor.execute(query, (hotel_id,))
        connection.commit()

        return {
            "message": "Hotel deleted successfully",
            "hotel_id": hotel_id
        }

    except mysql.connector.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete hotel because related records exist"
        )

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to delete hotel"
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
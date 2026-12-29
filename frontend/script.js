
// StayPoint API Base URL
const API_URL = "https://staypoint-hotel-management-sql-api-production.up.railway.app";
async function authorizedFetch(url, options = {}) {
    const token = sessionStorage.getItem("staypoint_token");

    if (!token) {
        window.location.replace("login.html");
        throw new Error("Please login first");
    }

    const response = await fetch(url, {
        ...options,
        headers: {
            ...options.headers,
            "Authorization": `Bearer ${token}`
        }
    });

    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("staypoint_token");
        window.location.replace("login.html");
        throw new Error("Session expired. Please login again.");
    }

    return response;
}
let allHotels = [];
let allRooms = [];
let allGuests = [];
let allBookings = [];
let allStays = [];
let allStaff = [];

// Fetch hotel information
async function loadHotels() {

    try {

        const response = await authorizedFetch(`${API_URL}/hotels`);

        if (!response.ok) {
            throw new Error("Unable to fetch hotel data");
        }

        const data = await response.json();

        // Display total hotels
        document.getElementById("totalHotels").textContent =
            data.count;

        console.log("Hotel Data:", data);

    } catch (error) {

        console.error("Hotel API Error:", error);

        document.getElementById("totalHotels").textContent =
            "Error";
    }
}


// Load dashboard data
loadHotels();

async function loadGuests() {

    try {
        const response = await authorizedFetch(`${API_URL}/guests`);

        if (!response.ok) {
            throw new Error("Unable to fetch guests");
        }

        const data = await response.json();

        document.getElementById("totalGuests").textContent =
            data.count;

        console.log("Guest Data:", data);

    } catch (error) {
        console.error("Guest API Error:", error);
    }
}


async function loadBookings() {

    try {
        const response = await authorizedFetch(
    `${API_URL}/bookings?page=1&limit=10`
);

        if (!response.ok) {
            throw new Error("Unable to fetch bookings");
        }

        const data = await response.json();


        // Display booking records in the table
        const table = document.getElementById("bookingTable");

        table.innerHTML = "";

        data.bookings.forEach(booking => {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${booking.BOOKING_ID}</td>
                <td>${booking.GUEST_ID}</td>
                <td>${booking.HOTEL_ID}</td>
                <td>${booking.BOOKING_CHANNEL}</td>
                <td>₹${Number(booking.TOTAL_AMOUNT).toLocaleString("en-IN")}</td>
            `;

            table.appendChild(row);
        });

        console.log("Booking Data:", data);

    } catch (error) {
        console.error("Booking API Error:", error);
    }
}

loadHotels();
loadGuests();
loadBookings();


async function loadRevenue() {
    try {
        const response = await authorizedFetch(`${API_URL}/booking-summary`);

        if (!response.ok) {
            throw new Error("Unable to fetch booking summary");
        }

        const data = await response.json();

        // Display total bookings
document.getElementById("totalBookings").textContent =
    Number(data.TOTAL_BOOKINGS).toLocaleString("en-IN");

        document.getElementById("totalRevenue").textContent =
            "₹" + Number(data.TOTAL_REVENUE).toLocaleString("en-IN", {
                maximumFractionDigits: 2
            });

        console.log("Revenue Data:", data);

    } catch (error) {
        console.error("Revenue API Error:", error);
        document.getElementById("totalRevenue").textContent = "Error";
    }
}

loadHotels();
loadGuests();
loadBookings();
loadRevenue();




async function loadBookingChannelChart() {
    try {
        const response = await authorizedFetch(`${API_URL}/booking-channel-summary`);

        if (!response.ok) {
            throw new Error("Unable to fetch booking channel data");
        }

        const data = await response.json();

        // Get canvas FIRST
        const ctx = document.getElementById("bookingChart");

        // Destroy previous chart if it exists
        const existingChart = Chart.getChart(ctx);

        if (existingChart) {
            existingChart.destroy();
        }

        const labels = data.channel_summary.map(
            item => item.BOOKING_CHANNEL
        );

        const bookings = data.channel_summary.map(
            item => item.TOTAL_BOOKINGS
        );

        new Chart(ctx, {
            type: "doughnut",
            data: {
                labels: labels,
                datasets: [{
                    label: "Total Bookings",
                    data: bookings
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom"
                    },
                    title: {
                        display: true,
                        text: "Bookings by Channel"
                    }
                }
            }
        });

        console.log("Booking Channel Data:", data);

    } catch (error) {
        console.error("Booking Channel Chart Error:", error);
    }
}


loadHotels();
loadGuests();
loadBookings();
loadRevenue();
loadBookingChannelChart();



async function loadHotelRevenueChart() {
    try {
        const response = await authorizedFetch(`${API_URL}/hotel-revenue`);

        if (!response.ok) {
            throw new Error("Unable to fetch hotel revenue");
        }

        const data = await response.json();

        // Get canvas FIRST
        const ctx = document.getElementById("revenueChart");

        // Destroy previous chart if it exists
        const existingChart = Chart.getChart(ctx);

        if (existingChart) {
            existingChart.destroy();
        }

        const validHotels = data.hotel_revenue
            .filter(hotel =>
                hotel.HOTEL_NAME !== "string" &&
                hotel.TOTAL_REVENUE !== null &&
                Number(hotel.TOTAL_REVENUE) > 0
            )
            .sort((a, b) =>
                Number(b.TOTAL_REVENUE) - Number(a.TOTAL_REVENUE)
            )
            .slice(0, 10);

        const labels = validHotels.map(
            hotel => hotel.HOTEL_NAME
        );

        const revenue = validHotels.map(
            hotel => hotel.TOTAL_REVENUE
        );

        new Chart(ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Total Revenue (₹)",
                    data: revenue
                }]
            },
            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: "Top 10 Hotels by Revenue"
                    }
                }
            }
        });

        console.log("Hotel Revenue Data:", validHotels);

    } catch (error) {
        console.error("Hotel Revenue Chart Error:", error);
    }
}


loadHotels();
loadGuests();
loadBookings();
loadRevenue();
loadBookingChannelChart();
loadHotelRevenueChart();


// SIDEBAR NAVIGATION


// SIDEBAR PAGE NAVIGATION

const navLinks = document.querySelectorAll(".nav-link");

const pageSections = document.querySelectorAll(".page-section");

const pageTitle = document.getElementById("pageTitle");

navLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        // Get selected page
        const selectedPage = this.dataset.page;

        // Remove active class from all links
        navLinks.forEach(item => {
            item.classList.remove("active");
        });

        // Highlight selected link
        this.classList.add("active");

        // Hide all page sections
        pageSections.forEach(section => {
            section.style.display = "none";
        });

        // Show selected page
        const selectedSection = document.getElementById(
            `page-${selectedPage}`
        );

        if (selectedSection) {
            selectedSection.style.display = "block";
        }

        if (selectedPage === "reports") {
    loadReports();
}

        // Update topbar title
        pageTitle.textContent =
            selectedPage.charAt(0).toUpperCase() +
            selectedPage.slice(1) +
            (selectedPage === "dashboard" ? " Overview" : " Management");

        // Fix chart sizing when returning to dashboard
        if (selectedPage === "dashboard") {
            setTimeout(() => {
                if (window.bookingChartInstance) {
                    window.bookingChartInstance.resize();
                }
                if (window.revenueChartInstance) {
                    window.revenueChartInstance.resize();
                }
            }, 100);
        }

        console.log("Opened Page:", selectedPage);

    });

});


// LOAD HOTELS TABLE

async function loadHotelsTable() {
    try {
        const response = await authorizedFetch(`${API_URL}/hotels`);

        if (!response.ok) {
            throw new Error("Unable to fetch hotel records");
        }

        const data = await response.json();
        allHotels = data.hotels;

        displayHotels(allHotels);

        table.innerHTML = "";

        data.hotels.forEach(hotel => {

            const row = document.createElement("tr");

            const values = [
                hotel.HOTEL_ID,
                hotel.HOTEL_NAME,
                hotel.CITY,
                hotel.STAR_RATING,
                hotel.TOTAL_ROOMS,
                hotel.OPENED_DATE
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "-";
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

        console.log("Hotels Table Data:", data);

    } catch (error) {
        console.error("Hotels Table Error:", error);
    }
}
loadHotels();
loadGuests();
loadBookings();
loadRevenue();
loadBookingChannelChart();
loadHotelRevenueChart();
loadHotelsTable();


function displayHotels(hotels) {

    const table = document.getElementById("hotelsTable");

    table.innerHTML = "";

    if (hotels.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7">No hotels found.</td>
            </tr>
        `;
        return;
    }

    hotels.forEach(hotel => {

        const row = document.createElement("tr");

        const values = [
            hotel.HOTEL_ID,
            hotel.HOTEL_NAME,
            hotel.CITY,
            hotel.STAR_RATING,
            hotel.TOTAL_ROOMS,
            hotel.OPENED_DATE
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        // ACTIONS COLUMN
        const actionCell = document.createElement("td");

        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";

        deleteBtn.addEventListener("click", function () {
            deleteHotel(hotel.HOTEL_ID);
        });

        actionCell.appendChild(deleteBtn);
        row.appendChild(actionCell);

        table.appendChild(row);
    });
}

// DELETE HOTEL

async function deleteHotel(hotelId) {

    const confirmDelete = confirm(
        `Are you sure you want to delete hotel ${hotelId}?`
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await authorizedFetch(
            `${API_URL}/hotels/${encodeURIComponent(hotelId)}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to delete hotel");
        }

        alert("Hotel deleted successfully!");

        await loadHotelsTable();
        await loadHotels();

    } catch (error) {

        console.error("Delete Hotel Error:", error);
        alert(error.message);

    }
}

// HOTEL SEARCH

document.getElementById("hotelSearch").addEventListener("input", function() {

    const searchValue = this.value.toLowerCase();

    const filteredHotels = allHotels.filter(hotel =>
        hotel.HOTEL_NAME.toLowerCase().includes(searchValue) ||
        hotel.CITY.toLowerCase().includes(searchValue)
    );

    displayHotels(filteredHotels);

});

// LOAD ROOMS FROM API
async function loadRoomsTable() {
    try {
        const response = await authorizedFetch(`${API_URL}/rooms`);
        const data = await response.json();

        allRooms = data.rooms;
        displayRooms(allRooms);

    } catch (error) {
        console.error("Error loading rooms:", error);
        document.getElementById("roomsTable").innerHTML =
            `<tr><td colspan="7">Unable to load rooms.</td></tr>`;
    }
}


// DISPLAY ROOMS IN TABLE
function displayRooms(rooms) {
    const table = document.getElementById("roomsTable");

    table.innerHTML = "";

    if (rooms.length === 0) {
        table.innerHTML =
            `<tr><td colspan="7">No rooms found.</td></tr>`;
        return;
    }

    rooms.forEach(room => {
        const row = document.createElement("tr");

        const values = [
            room.ROOM_ID,
            room.HOTEL_ID,
            room.ROOM_TYPE,
            room.FLOOR_NO,
            room.MAX_OCCUPANCY,
            `₹${Number(room.PRICE_PER_NIGHT).toLocaleString("en-IN")}`,
            room.IS_ACTIVE
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// ROOM SEARCH FUNCTION
document.getElementById("roomSearch").addEventListener("input", function () {
    const searchValue = this.value.toLowerCase();

    const filteredRooms = allRooms.filter(room =>
        room.ROOM_ID.toLowerCase().includes(searchValue) ||
        room.HOTEL_ID.toLowerCase().includes(searchValue) ||
        room.ROOM_TYPE.toLowerCase().includes(searchValue)
    );

    displayRooms(filteredRooms);
});

loadRoomsTable();


// LOAD GUESTS FROM API
async function loadGuestsTable() {
    try {
        const response = await authorizedFetch(`${API_URL}/guests`);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        allGuests = data.guests || [];

        displayGuests(allGuests);

    } catch (error) {
        console.error("Error loading guests:", error);

        document.getElementById("guestsTable").innerHTML =
            `<tr><td colspan="7">Unable to load guests.</td></tr>`;
    }
}


// DISPLAY GUESTS IN TABLE
function displayGuests(guests) {
    const table = document.getElementById("guestsTable");

    table.innerHTML = "";

    if (guests.length === 0) {
        table.innerHTML =
            `<tr><td colspan="7">No guests found.</td></tr>`;
        return;
    }

    guests.forEach(guest => {
        const row = document.createElement("tr");

        const values = [
            guest.GUEST_ID,
            guest.GUEST_NAME,
            guest.CITY,
            guest.GUEST_TYPE,
            guest.PREFERED_ROOMTYPE,
            guest.LOYALTY_TIER,
            guest.ACCOUNT_SINCE
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// GUEST SEARCH FUNCTION
document.getElementById("guestSearch").addEventListener("input", function () {
    const searchValue = this.value.toLowerCase();

    const filteredGuests = allGuests.filter(guest =>
        String(guest.GUEST_ID ?? "").toLowerCase().includes(searchValue) ||
        String(guest.GUEST_NAME ?? "").toLowerCase().includes(searchValue) ||
        String(guest.CITY ?? "").toLowerCase().includes(searchValue)
    );

    displayGuests(filteredGuests);
});

loadGuestsTable();

// LOAD ALL BOOKINGS FROM API
async function loadBookingsTable() {
    try {
        const response = await authorizedFetch(
    `${API_URL}/booking-details`
);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        allBookings = data.booking_details;

        console.log("Total bookings loaded:", data.count);

        displayBookings(allBookings);

    } catch (error) {
        console.error("Booking Table Error:", error);

        document.getElementById("bookingsTable").innerHTML =
            `<tr><td colspan="8">Unable to load bookings.</td></tr>`;
    }
}


// DISPLAY BOOKINGS IN TABLE
function displayBookings(bookings) {
    const table = document.getElementById("bookingsTable");

    table.innerHTML = "";

    if (!bookings || bookings.length === 0) {
        table.innerHTML =
            `<tr><td colspan="8">No bookings found.</td></tr>`;
        return;
    }

    bookings.forEach(booking => {
        const row = document.createElement("tr");

        const values = [
            booking.BOOKING_ID,
            booking.GUEST_ID,
            booking.HOTEL_ID,
            booking.BOOKING_DATE,
            booking.ROOM_TYPE_REQUESTED,
            booking.BOOKING_CHANNEL,
            booking.NIGHTS_BOOKED,
            booking.TOTAL_AMOUNT == null
                ? "-"
                : "₹" + Number(booking.TOTAL_AMOUNT).toLocaleString("en-IN")
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// BOOKING SEARCH FUNCTION
document.getElementById("bookingSearch").addEventListener("input", function () {

    const searchValue = this.value.toLowerCase();

    const filteredBookings = allBookings.filter(booking =>
        String(booking.BOOKING_ID ?? "").toLowerCase().includes(searchValue) ||
        String(booking.GUEST_ID ?? "").toLowerCase().includes(searchValue) ||
        String(booking.HOTEL_ID ?? "").toLowerCase().includes(searchValue)
    );

    displayBookings(filteredBookings);
});

loadBookingsTable();

// LOAD ALL STAYS FROM API
async function loadStaysTable() {
    try {
        const response = await authorizedFetch(`${API_URL}/stays`);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        console.log("Stay Data:", data);

        allStays = data.stays;

        displayStays(allStays);

        console.log("Total stays loaded:", data.count);

    } catch (error) {
        console.error("Stays Table Error:", error);

        document.getElementById("staysTable").innerHTML =
            `<tr><td colspan="10">Unable to load stays.</td></tr>`;
    }
}


// DISPLAY STAYS IN TABLE
function displayStays(stays) {
    const table = document.getElementById("staysTable");

    table.innerHTML = "";

    if (!stays || stays.length === 0) {
        table.innerHTML =
            `<tr><td colspan="10">No stays found.</td></tr>`;
        return;
    }

    stays.forEach(stay => {
        const row = document.createElement("tr");

        const values = [
            stay.STAY_ID,
            stay.BOOKING_ID,
            stay.ROOM_ID,
            stay.STAFF_ID,
            stay.CHECK_IN_DATE,
            stay.CHECK_OUT_DATE,
            stay.STATUS_,
            stay.NIGHTS_STAYED,
            stay.SERVICE_REQUESTS,
            stay.STAY_DURATION_HOURS
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// STAY SEARCH FUNCTION
document.getElementById("staySearch").addEventListener("input", function () {

    const searchValue = this.value.toLowerCase();

    const filteredStays = allStays.filter(stay =>
        String(stay.STAY_ID ?? "").toLowerCase().includes(searchValue) ||
        String(stay.BOOKING_ID ?? "").toLowerCase().includes(searchValue) ||
        String(stay.ROOM_ID ?? "").toLowerCase().includes(searchValue)
    );

    displayStays(filteredStays);
});

loadStaysTable();

// LOAD ALL STAFF FROM API
async function loadStaffTable() {
    try {
        const response = await authorizedFetch(`${API_URL}/staff`);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        console.log("Staff Data:", data);

        allStaff = data.staff;

        displayStaff(allStaff);

        console.log("Total staff loaded:", data.count);

    } catch (error) {
        console.error("Staff Table Error:", error);

        document.getElementById("staffTable").innerHTML =
            `<tr><td colspan="6">Unable to load staff.</td></tr>`;
    }
}


// DISPLAY STAFF IN TABLE
function displayStaff(staff) {
    const table = document.getElementById("staffTable");

    table.innerHTML = "";

    if (!staff || staff.length === 0) {
        table.innerHTML =
            `<tr><td colspan="6">No staff found.</td></tr>`;
        return;
    }

    staff.forEach(member => {
        const row = document.createElement("tr");

        const values = [
            member.STAFF_ID,
            member.STAFF_NAME,
            member.HIRE_DATE,
            member.RATING,
            member.DEPARTMENT,
            member.IS_ACTIVE
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// STAFF SEARCH FUNCTION
document.getElementById("staffSearch").addEventListener("input", function () {

    const searchValue = this.value.toLowerCase();

    const filteredStaff = allStaff.filter(member =>
        String(member.STAFF_ID ?? "").toLowerCase().includes(searchValue) ||
        String(member.STAFF_NAME ?? "").toLowerCase().includes(searchValue) ||
        String(member.DEPARTMENT ?? "").toLowerCase().includes(searchValue)
    );

    displayStaff(filteredStaff);
});

loadStaffTable();

// REPORT CHART INSTANCES
let reportBookingChartInstance = null;
let reportRevenueChartInstance = null;
let reportStayChartInstance = null;


// LOAD REPORTS
async function loadReports() {
    loadReportBookingChart();
    loadReportRevenueChart();
    loadReportStayChart();
}



async function loadReportBookingChart() {
    try {
        const response = await authorizedFetch(
            `${API_URL}/booking-channel-summary`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch booking performance data");
        }

        const data = await response.json();

        const ctx = document.getElementById("reportBookingChart");

        const existingChart = Chart.getChart(ctx);

        if (existingChart) {
            existingChart.destroy();
        }

        const labels = data.channel_summary.map(
            item => item.BOOKING_CHANNEL
        );

        const bookings = data.channel_summary.map(
            item => item.TOTAL_BOOKINGS
        );

        reportBookingChartInstance = new Chart(ctx, {
            type: "doughnut",
            data: {
                labels: labels,
                datasets: [{
                    label: "Total Bookings",
                    data: bookings
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom"
                    },
                    title: {
                        display: true,
                        text: "Booking Performance by Channel"
                    }
                }
            }
        });

        console.log("Report Booking Data:", data);

    } catch (error) {
        console.error("Report Booking Chart Error:", error);
    }
}




// HOTEL REVENUE REPORT
async function loadReportRevenueChart() {
    try {
        const response = await authorizedFetch(`${API_URL}/hotel-revenue`);
        const data = await response.json();

        const validHotels = data.hotel_revenue.filter(item =>
            item.HOTEL_NAME !== "string" &&
            item.TOTAL_REVENUE !== null &&
            Number(item.TOTAL_REVENUE) > 0
        );

        const topHotels = validHotels
            .sort((a, b) =>
                Number(b.TOTAL_REVENUE) - Number(a.TOTAL_REVENUE)
            )
            .slice(0, 10);

        const ctx = document.getElementById("reportRevenueChart");

        if (reportRevenueChartInstance) {
            reportRevenueChartInstance.destroy();
        }

        reportRevenueChartInstance = new Chart(ctx, {
            type: "bar",
            data: {
                labels: topHotels.map(item => item.HOTEL_NAME),
                datasets: [{
                    label: "Revenue (₹)",
                    data: topHotels.map(item => item.TOTAL_REVENUE)
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: "y"
            }
        });

    } catch (error) {
        console.error("Report Revenue Chart Error:", error);
    }
}



// STAY STATUS REPORT

async function loadReportStayChart() {
    try {
        const response = await authorizedFetch(`${API_URL}/stay-summary`);
        
        const data = await response.json();

        const ctx = document.getElementById("reportStayChart");

        if (reportStayChartInstance) {
            reportStayChartInstance.destroy();
        }

        reportStayChartInstance = new Chart(ctx, {
            type: "pie",
            data: {
                labels: data.stay_summary.map(item => item.STATUS_),
                datasets: [{
                    label: "Total Stays",
                    data: data.stay_summary.map(item => item.TOTAL_STAYS)
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });

    } catch (error) {
        console.error("Report Stay Chart Error:", error);
    }
}

loadReports();


const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function() {
        sessionStorage.removeItem("staypoint_token");
        window.location.replace("login.html");
    });
}


// SHOW AND HIDE ADD HOTEL FORM

document.getElementById("addHotelBtn").addEventListener("click", function () {
    document.getElementById("hotelFormContainer").style.display = "block";
});

document.getElementById("cancelHotelBtn").addEventListener("click", function () {
    document.getElementById("hotelFormContainer").style.display = "none";
    document.getElementById("hotelForm").reset();
});

// SAVE NEW HOTEL

document.getElementById("hotelForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const hotelData = {
        HOTEL_ID: document.getElementById("hotelId").value.trim(),
        HOTEL_NAME: document.getElementById("hotelName").value.trim(),
        CITY: document.getElementById("hotelCity").value.trim(),
        STAR_RATING: Number(document.getElementById("hotelRating").value),
        TOTAL_ROOMS: Number(document.getElementById("hotelRooms").value),
        OPENED_DATE: document.getElementById("hotelDate").value
    };

    try {
        const response = await authorizedFetch(`${API_URL}/hotels`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(hotelData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to add hotel");
        }

        alert("Hotel added successfully!");

        document.getElementById("hotelForm").reset();
        document.getElementById("hotelFormContainer").style.display = "none";

        await loadHotelsTable();
        await loadHotels();

    } catch (error) {
        console.error("Add Hotel Error:", error);
        alert(error.message);
    }
});
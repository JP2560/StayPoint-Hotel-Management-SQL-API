
const API_URL = "https://staypoint-hotel-management-sql-api-production.up.railway.app";

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");
    const button = document.getElementById("loginButton");

    button.disabled = true;
    button.textContent = "Signing in...";
    message.textContent = "";

    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Login failed");
        }

        sessionStorage.setItem("staypoint_token", data.access_token);

        message.style.color = "green";
        message.textContent = "Login successful! Redirecting...";

        setTimeout(function() {
            window.location.href = "index.html";
        }, 700);

    } catch (error) {
        message.style.color = "#dc2626";
        message.textContent = error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Sign In";
    }
});

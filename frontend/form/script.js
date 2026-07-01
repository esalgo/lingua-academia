/**
 * script.js
 * Handles form submission and communication with the n8n webhook.
 *
 * Rule compliance:
 * - No external libraries or SDKs
 * - Pure fetch API toward the n8n Webhook URL
 */

// -----------------------------------------------------------------
// CONFIGURATION
// Replace WEBHOOK_URL with your actual n8n Webhook Production URL.
// -----------------------------------------------------------------

// Replace with your real n8n Webhook URL
// const WEBHOOK_URL = "https://prueba010.app.n8n.cloud/webhook-test/language-academy-web";
const WEBHOOK_URL = "https://prueba010.app.n8n.cloud/webhook/language-academy-web"

const form        = document.getElementById("contactForm");
const submitBtn   = document.getElementById("submitBtn");
const responseBox = document.getElementById("responseBox");
const responseText = document.getElementById("responseText");
const errorBox    = document.getElementById("errorBox");
const errorText   = document.getElementById("errorText");

form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const name    = document.getElementById("name").value.trim();
    const email   = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();

    // Basic validation
    if (!name || !email || !message) {
        showError("Please fill in all fields.");
        return;
    }

    // UI: loading state
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    hideAll();

    // Normalized payload (as required by the n8n protocol)
    const payload = {
        canal:       "web",
        nombre:      name,
        email:       email,
        telegram_id: null,
        mensaje:     message,
        timestamp:   new Date().toISOString(),
        metadata:    {}
    };

    try {
        const res = await fetch(WEBHOOK_URL, {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify(payload)
        });

        if (!res.ok) throw new Error("Server error: " + res.status);

        const data = await res.json();
        const reply = data.output || data.respuesta || "Message received. We'll get back to you soon.";

        responseText.textContent = reply;
        responseBox.classList.remove("hidden");
        form.reset();

    } catch (err) {
        showError("Could not send your message. Please try again later.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Message";
    }
});

function showError(msg) {
    errorText.textContent = msg;
    errorBox.classList.remove("hidden");
}

function hideAll() {
    responseBox.classList.add("hidden");
    errorBox.classList.add("hidden");
}
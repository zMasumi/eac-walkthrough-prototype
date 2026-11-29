// Registration page: sends the new account to the server.
// Saved: the user is logged in and goes to the dashboard. Problem: show the server's message.
const registerForm = document.getElementById("registerForm");
const registerError = document.getElementById("registerError");
const registerButton = document.getElementById("registerButton");

function showError(message) {
  registerError.textContent = message;
  registerError.hidden = false;
}

registerForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  registerError.hidden = true;
  registerButton.disabled = true;
  registerButton.textContent = "Creating account...";

  try {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: document.getElementById("fullName").value,
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
        enrolleeType: document.getElementById("enrolleeType").value
      })
    });

    if (response.ok) {
      window.location.href = "dashboard.html";
      return;
    }

    const data = await response.json().catch(() => ({}));
    showError(data.error || "Registration failed. Please try again.");
  } catch (err) {
    showError("Cannot reach the server. Please try again later.");
  }

  registerButton.disabled = false;
  registerButton.textContent = "Register";
});

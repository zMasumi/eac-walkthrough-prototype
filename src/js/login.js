// Login page: sends the email and password to the server.
// Correct: go to the dashboard. Wrong: show the error message from the server.
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const loginButton = document.getElementById("loginButton");
const passwordInput = document.getElementById("password");

function showError(message) {
  loginError.textContent = message;
  loginError.hidden = false;
}

loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  loginError.hidden = true;
  loginButton.disabled = true;
  loginButton.textContent = "Logging in...";

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("email").value,
        password: passwordInput.value
      })
    });

    if (response.ok) {
      window.location.href = "dashboard.html";
      return;
    }

    const data = await response.json().catch(() => ({}));
    showError(data.error || "Login failed. Please try again.");
    passwordInput.value = "";
    passwordInput.focus();
  } catch (err) {
    showError("Cannot reach the server. Please try again later.");
  }

  loginButton.disabled = false;
  loginButton.textContent = "Log In";
});

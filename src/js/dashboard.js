// Dashboard: shows who is logged in. Anyone not logged in is sent to the login page.
const ENROLLEE_TYPES = { new: "New Student", transferee: "Transferee", returnee: "Returnee" };

async function showCurrentUser() {
  try {
    const response = await fetch("/api/auth/me");
    if (!response.ok) {
      window.location.href = "login.html";
      return;
    }

    const { user } = await response.json();
    document.getElementById("welcome").textContent = "Welcome, " + user.fullName + "!";
    document.getElementById("enrolleeType").textContent =
      "Enrollee type: " + (ENROLLEE_TYPES[user.enrolleeType] || user.enrolleeType);
  } catch (err) {
    document.getElementById("welcome").textContent = "Cannot reach the server. Please try again later.";
  }
}

document.getElementById("logoutButton").addEventListener("click", async function () {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch (err) {
    // Go to the login page anyway.
  }
  window.location.href = "login.html";
});

showCurrentUser();

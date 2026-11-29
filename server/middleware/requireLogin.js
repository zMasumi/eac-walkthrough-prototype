// Add these to any route that only logged-in users may use.

// For API routes: answers 401 with a JSON error.
function requireLogin(req, res, next) {
  if (req.session.user) return next();
  res.status(401).json({ error: "Please log in first." });
}

// For pages: sends the visitor to the login page instead.
function requireLoginPage(req, res, next) {
  if (req.session.user) return next();
  res.redirect("/login.html");
}

module.exports = { requireLogin, requireLoginPage };

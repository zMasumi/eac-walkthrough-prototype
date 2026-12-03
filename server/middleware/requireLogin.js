// Add these to any route that only logged-in users, or only some roles, may use.
// Roles: student, staff, admin (see database/users.sql).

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

// For API routes only some roles may use, e.g. requireRole("staff", "admin").
function requireRole(...roles) {
  return (req, res, next) => {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: "Please log in first." });
    if (!roles.includes(user.role)) {
      return res.status(403).json({ error: "You don't have permission to do that." });
    }
    next();
  };
}

// For pages only some roles may open. Everyone else goes back to their dashboard.
function requireRolePage(...roles) {
  return (req, res, next) => {
    const user = req.session.user;
    if (!user) return res.redirect("/login.html");
    if (!roles.includes(user.role)) return res.redirect("/dashboard.html");
    next();
  };
}

// Reloads the logged-in user from the database, so that when an admin changes
// someone's role or disables their account, it takes effect on their very next
// click instead of at their next login. A disabled or deleted account is logged out.
function refreshSessionUser(users) {
  return async (req, res, next) => {
    if (!req.session.user) return next();

    const user = await users.findUserById(req.session.user.id);
    if (!user || !user.is_active) {
      delete req.session.user;
    } else {
      req.session.user = sessionUser(user);
    }
    next();
  };
}

// What the session remembers about the logged-in user (a row from the users table).
function sessionUser(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    enrolleeType: user.enrollee_type || null,
    role: user.role
  };
}

module.exports = { requireLogin, requireLoginPage, requireRole, requireRolePage, refreshSessionUser, sessionUser };

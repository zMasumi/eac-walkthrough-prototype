// Login API:
//   POST /api/auth/login   { email, password }  logs the user in
//   POST /api/auth/logout                       logs the user out
//   GET  /api/auth/me                           the logged-in user (401 if nobody is logged in)
const express = require("express");
const bcrypt = require("bcryptjs");
const { requireLogin } = require("../middleware/requireLogin");

// Checked when the email is not registered, so that a wrong email takes as long
// as a wrong password and the answer doesn't reveal which emails have accounts.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("not-a-real-password", 10);

function createAuthRouter({ users, sessionCookie }) {
  const router = express.Router();

  router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ error: "Please enter your email and password." });
    }

    const user = await users.findUserByEmail(email.trim());
    const passwordMatches = await bcrypt.compare(password, user ? user.password_hash : DUMMY_PASSWORD_HASH);

    if (!user || !passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // Start a fresh session (new session ID) so an old cookie can't be reused.
    await regenerateSession(req);
    req.session.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      enrolleeType: user.enrollee_type
    };

    res.json({ message: "Login successful.", user: req.session.user });
  });

  router.post("/logout", (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie(sessionCookie);
      res.json({ message: "Logged out." });
    });
  });

  router.get("/me", requireLogin, (req, res) => {
    res.json({ user: req.session.user });
  });

  return router;
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

module.exports = { createAuthRouter };

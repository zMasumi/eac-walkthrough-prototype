// Account API:
//   POST /api/auth/register  { fullName, email, password, enrolleeType }  creates an account and logs it in
//   POST /api/auth/login     { email, password }  logs the user in
//   POST /api/auth/logout                         logs the user out
//   GET  /api/auth/me                             the logged-in user (401 if nobody is logged in)
const express = require("express");
const bcrypt = require("bcryptjs");
const { requireLogin } = require("../middleware/requireLogin");

// Checked when the email is not registered, so that a wrong email takes as long
// as a wrong password and the answer doesn't reveal which emails have accounts.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("not-a-real-password", 10);

// Must match the enrollee_type column in database/users.sql.
const ENROLLEE_TYPES = ["new", "transferee", "returnee"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_TAKEN = "An account with this email already exists.";

function createAuthRouter({ users, sessionCookie }) {
  const router = express.Router();

  router.post("/register", async (req, res) => {
    const problem = checkRegistration(req.body || {});
    if (problem) {
      return res.status(400).json({ error: problem });
    }

    const fullName = req.body.fullName.trim();
    const email = req.body.email.trim().toLowerCase();
    const { password, enrolleeType } = req.body;

    if (await users.findUserByEmail(email)) {
      return res.status(409).json({ error: EMAIL_TAKEN });
    }

    let id;
    try {
      const passwordHash = await bcrypt.hash(password, 10);
      id = await users.createUser({ fullName, email, passwordHash, enrolleeType });
    } catch (err) {
      // Someone registered the same email at the same moment.
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ error: EMAIL_TAKEN });
      }
      throw err;
    }

    await logIn(req, { id, full_name: fullName, email, enrollee_type: enrolleeType });
    res.status(201).json({ message: "Account created.", user: req.session.user });
  });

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

    await logIn(req, user);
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

// Returns what's wrong with the registration form, or null if it's fine.
function checkRegistration({ fullName, email, password, enrolleeType }) {
  const allText = [fullName, email, password, enrolleeType].every((value) => typeof value === "string");
  if (!allText || !fullName.trim() || !email.trim() || !password || !enrolleeType) {
    return "Please fill in all fields.";
  }
  if (fullName.trim().length > 100) return "Full name must be 100 characters or fewer.";
  if (email.trim().length > 100) return "Email must be 100 characters or fewer.";
  if (!EMAIL_PATTERN.test(email.trim())) return "Please enter a valid email address.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (bcrypt.truncates(password)) return "Password must be 72 characters or fewer.";
  if (!ENROLLEE_TYPES.includes(enrolleeType)) return "Please choose an enrollee type.";
  return null;
}

// Logs the user in: a fresh session (new session ID, so an old cookie can't be
// reused) that remembers who they are.
async function logIn(req, user) {
  await regenerateSession(req);
  req.session.user = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    enrolleeType: user.enrollee_type
  };
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

module.exports = { createAuthRouter };

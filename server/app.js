// Builds the Express app: login sessions, the API routes, and the website pages in src/.
// server/index.js starts it. The tests in tests/ build their own copy with fake users.
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const session = require("express-session");

const { createAuthRouter } = require("./routes/auth");
const { requireLoginPage } = require("./middleware/requireLogin");

const PUBLIC_DIR = path.join(__dirname, "..", "src");
const SESSION_COOKIE = "eac.sid";
const TWO_HOURS = 2 * 60 * 60 * 1000;

function createApp(options = {}) {
  // Real database queries, unless the tests pass in fake ones.
  const users = options.users || require("./models/users");
  const sessionSecret = options.sessionSecret || process.env.SESSION_SECRET || randomSecret();

  const app = express();

  app.use(express.json({ limit: "10kb" }));

  // Login sessions: the browser only keeps a session ID cookie, and the user's
  // details stay on the server. Sessions are kept in memory, so restarting the
  // server logs everyone out.
  app.use(session({
    name: SESSION_COOKIE,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", maxAge: TWO_HOURS }
  }));

  // API routes. Their answers are never cached by the browser.
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api/auth", createAuthRouter({ users, sessionCookie: SESSION_COOKIE }));
  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  // Pages
  app.get("/", (req, res) => {
    res.redirect(req.session.user ? "/dashboard.html" : "/login.html");
  });

  // The dashboard is only for logged-in users. (dashboard.js also checks
  // /api/auth/me, which is what keeps each user's data private.)
  app.get(["/dashboard", "/dashboard.html"], requireLoginPage, (req, res) => {
    res.set("Cache-Control", "no-store");
    res.sendFile(path.join(PUBLIC_DIR, "dashboard.html"));
  });

  app.use(express.static(PUBLIC_DIR));

  // Errors: log the details for us, show the user a short message.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
      error: status >= 500 ? "Something went wrong. Please try again later." : "Invalid request."
    });
  });

  return app;
}

function randomSecret() {
  console.warn("SESSION_SECRET is not set in .env, so a random one is used. Everyone is logged out whenever the server restarts.");
  return crypto.randomBytes(32).toString("hex");
}

module.exports = { createApp };

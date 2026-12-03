// Builds the Express app: login sessions, the API routes, and the website pages in src/.
// server/index.js starts it. The tests in tests/ build their own copy with fake database queries.
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const session = require("express-session");

const { createAuthRouter } = require("./routes/auth");
const { createWalkthroughRouter } = require("./routes/walkthrough");
const { createOrientationRouter } = require("./routes/orientation");
const { createStaffRouter } = require("./routes/staff");
const { createAdminRouter } = require("./routes/admin");
const { refreshSessionUser, requireRolePage } = require("./middleware/requireLogin");

const PUBLIC_DIR = path.join(__dirname, "..", "src");
const SESSION_COOKIE = "eac.sid";
const TWO_HOURS = 2 * 60 * 60 * 1000;

// The database queries the app uses, one file each in server/models/. The
// tests replace every one of them with a fake (tests/helpers/testApp.js), so
// they never touch the real database.
const MODEL_NAMES = ["users", "activity", "steps", "progress", "orientation", "reports"];

// Pages that need a login, and the roles that may open each one. Every other
// page in src/ (login, register, orientation) is open to everyone.
const PROTECTED_PAGES = {
  dashboard: ["student", "staff", "admin"],
  walkthrough: ["student"],
  staff: ["staff", "admin"],
  users: ["admin"],
  reports: ["admin"]
};

function createApp(options = {}) {
  // Real database queries, unless the tests pass in fake ones.
  const models = {};
  for (const name of MODEL_NAMES) {
    models[name] = options[name] || require(`./models/${name}`);
  }
  const sessionSecret = options.sessionSecret || process.env.SESSION_SECRET || randomSecret();

  const app = express();

  app.use(express.json({ limit: "32kb" }));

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

  // Before anything that depends on who is logged in, reload their account,
  // so role changes and disabled accounts take effect right away.
  const refreshUser = refreshSessionUser(models.users);

  // API routes. Their answers are never cached by the browser.
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  }, refreshUser);
  app.use("/api/auth", createAuthRouter({ ...models, sessionCookie: SESSION_COOKIE }));
  app.use("/api/walkthrough", createWalkthroughRouter(models));
  app.use("/api/orientation", createOrientationRouter(models));
  app.use("/api/staff", createStaffRouter(models));
  app.use("/api/admin", createAdminRouter(models));
  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  // Pages
  app.get("/", refreshUser, (req, res) => {
    res.redirect(req.session.user ? "/dashboard.html" : "/login.html");
  });

  // Visitors who are not logged in go to the login page, and users whose role
  // can't use a page go back to their dashboard. This only hides the pages:
  // the data on them comes from the API routes, which check again.
  for (const [page, roles] of Object.entries(PROTECTED_PAGES)) {
    app.get([`/${page}`, `/${page}.html`], refreshUser, requireRolePage(...roles), (req, res) => {
      res.set("Cache-Control", "no-store");
      res.sendFile(path.join(PUBLIC_DIR, `${page}.html`));
    });
  }

  // Browsers ask for /favicon.ico when they open something that isn't one of
  // our pages (like an API answer); the pages themselves link favicon.svg.
  app.get("/favicon.ico", (req, res) => res.redirect(301, "/favicon.svg"));

  app.use(express.static(PUBLIC_DIR));

  // Errors: log the details for us, show the user a short message.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: errorMessage(err, status) });
  });

  return app;
}

function errorMessage(err, status) {
  if (status >= 500) return "Something went wrong. Please try again later.";
  // Messages written for the user, e.g. by the checks in validate.js.
  if (err.userMessage) return err.userMessage;
  return "Invalid request.";
}

function randomSecret() {
  console.warn("SESSION_SECRET is not set in .env, so a random one is used. Everyone is logged out whenever the server restarts.");
  return crypto.randomBytes(32).toString("hex");
}

module.exports = { createApp, MODEL_NAMES };

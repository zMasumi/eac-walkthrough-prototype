// Admin API: user accounts and usage reports. Admins only.
//   GET  /api/admin/users       every account, newest first (never the passwords)
//   POST /api/admin/users       { fullName, email, password, role, enrolleeType }  adds an account
//   PUT  /api/admin/users/:id   { role, enrolleeType, isActive }  changes the role or student type,
//                               or disables / enables the account
//   GET  /api/admin/reports     the numbers for the Usage Reports page (see server/usageReport.js)
//
// Accounts are disabled instead of deleted, so their activity stays in the
// reports. A disabled account can't log in, and is logged out on its next click.
// Admins can't change their own account, so there is always at least one admin.
const express = require("express");
const bcrypt = require("bcryptjs");
const { requireRole } = require("../middleware/requireLogin");
const { buildUsageReport } = require("../usageReport");
const { ENROLLEE_TYPES, ROLES, InputError, text, oneOf, yesNo, parseId, accountProblem } = require("../validate");

const TYPE_NAMES = { new: "New Student", transferee: "Transferee", returnee: "Returnee" };
const ROLE_NAMES = { student: "Student", staff: "Staff", admin: "Admin" };
const EMAIL_TAKEN = "An account with this email already exists.";

function createAdminRouter({ users, reports, activity }) {
  const router = express.Router();
  router.use(requireRole("admin"));

  const logChange = (req, details) => activity.log(req.session.user.id, "account_changed", details);
  const allUsers = async () => ({ users: (await users.listUsers()).map(toAccount) });

  // ---------- User accounts ----------

  router.get("/users", async (req, res) => {
    res.json(await allUsers());
  });

  router.post("/users", async (req, res) => {
    const body = req.body || {};
    const fullName = text(body, "fullName", { label: "Full name", required: true, max: 100 });
    const email = text(body, "email", { label: "Email", required: true, max: 100 }).toLowerCase();
    if (typeof body.password !== "string" || !body.password) throw new InputError("Please enter a password.");
    const problem = accountProblem({ fullName, email, password: body.password });
    if (problem) throw new InputError(problem);
    const { role, enrolleeType } = roleAndType(body);

    if (await users.findUserByEmail(email)) throw new InputError(EMAIL_TAKEN, 409);
    try {
      const passwordHash = await bcrypt.hash(body.password, 10);
      await users.createUser({ fullName, email, passwordHash, enrolleeType, role });
    } catch (err) {
      // The same email was registered at the same moment.
      if (err.code === "ER_DUP_ENTRY") throw new InputError(EMAIL_TAKEN, 409);
      throw err;
    }

    await logChange(req, `Added ${describeRole(role, enrolleeType)} account "${fullName}"`);
    res.status(201).json(await allUsers());
  });

  router.put("/users/:id", async (req, res) => {
    const account = await users.findUserById(parseId(req.params.id, "Account"));
    if (!account) throw new InputError("Account not found.", 404);
    if (account.id === req.session.user.id) {
      throw new InputError("You can't change your own account. Ask another admin to do it.", 403);
    }
    const body = req.body || {};
    const { role, enrolleeType } = roleAndType(body);
    const isActive = yesNo(body.isActive, "Say whether the account can log in.");

    await users.updateUser(account.id, { role, enrolleeType, isActive });

    const changes = [];
    const before = describeRole(account.role, account.enrollee_type);
    const after = describeRole(role, enrolleeType);
    if (before !== after) changes.push(`changed from ${before} to ${after}`);
    if (Boolean(account.is_active) !== isActive) changes.push(isActive ? "enabled" : "disabled");
    if (changes.length > 0) await logChange(req, `Account "${account.full_name}" ${changes.join(" and ")}`);

    res.json(await allUsers());
  });

  // ---------- Usage reports ----------

  router.get("/reports", async (req, res) => {
    res.json(buildUsageReport(await reports.getReportData()));
  });

  return router;
}

// Students need a student type; staff and admins don't have one.
function roleAndType(body) {
  const role = oneOf(body.role, ROLES, "Choose a role.");
  if (role !== "student") return { role, enrolleeType: null };
  return { role, enrolleeType: oneOf(body.enrolleeType, ENROLLEE_TYPES, "Choose the student type.") };
}

// "New Student", "Transferee", "Staff" or "Admin": what the account is.
function describeRole(role, enrolleeType) {
  if (role === "student") return TYPE_NAMES[enrolleeType] || "Student";
  return ROLE_NAMES[role];
}

// A row from the users table, as the User Accounts page needs it.
function toAccount(row) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    enrollee_type: row.enrollee_type || null,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    last_login_at: row.last_login_at || null
  };
}

module.exports = { createAdminRouter };

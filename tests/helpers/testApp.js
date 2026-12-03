// Shared by the test files: builds the app with fake database queries that keep
// everything in memory, so the tests never need MySQL. Each fake works like the
// real query file in server/models/ that it replaces.
const bcrypt = require("bcryptjs");
const request = require("supertest");
const { createApp, MODEL_NAMES } = require("../../server/app");

// Every test account has this password.
const PASSWORD = "Test@1234";
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

const ACCOUNTS = {
  student: { id: 1, full_name: "Test Student", email: "student@example.com", enrollee_type: "new", role: "student" },
  staff: { id: 2, full_name: "Test Staff", email: "staff@example.com", enrollee_type: null, role: "staff" },
  admin: { id: 3, full_name: "Test Admin", email: "admin@example.com", enrollee_type: null, role: "admin" }
};

// Like server/models/users.js.
function fakeUsers(accounts = Object.values(ACCOUNTS)) {
  const rows = accounts.map((account) => ({
    password_hash: PASSWORD_HASH,
    is_active: 1,
    created_at: new Date("2026-12-01T08:00:00"),
    last_login_at: null,
    ...account
  }));
  const sameEmail = (a, b) => a.toLowerCase() === b.toLowerCase();
  const byId = (id) => rows.find((row) => row.id === id);
  const withoutPassword = ({ password_hash, ...row }) => ({ ...row });

  return {
    rows,
    async findUserByEmail(email) {
      return rows.find((row) => sameEmail(row.email, email)) || null;
    },
    async findUserById(id) {
      const row = byId(id);
      return row ? withoutPassword(row) : null;
    },
    async createUser({ fullName, email, passwordHash, enrolleeType, role = "student" }) {
      if (rows.some((row) => sameEmail(row.email, email))) {
        throw Object.assign(new Error("Duplicate entry"), { code: "ER_DUP_ENTRY" });
      }
      const id = Math.max(0, ...rows.map((row) => row.id)) + 1;
      rows.push({
        id, full_name: fullName, email, password_hash: passwordHash, enrollee_type: enrolleeType || null,
        role, is_active: 1, created_at: new Date(), last_login_at: null
      });
      return id;
    },
    async recordLogin(id) {
      byId(id).last_login_at = new Date();
    },
    async listUsers() {
      return rows.map(withoutPassword).reverse();
    },
    async updateUser(id, { role, enrolleeType, isActive }) {
      Object.assign(byId(id), { role, enrollee_type: enrolleeType || null, is_active: isActive ? 1 : 0 });
    }
  };
}

// Like server/models/activity.js.
function fakeActivity() {
  const entries = [];
  return {
    entries,
    async log(userId, action, details = "") {
      entries.push({ user_id: userId || null, action, details: String(details).slice(0, 255), created_at: new Date() });
    }
  };
}

// The app with fakes for every model. Pass your own fake to replace one, e.g.
// createTestApp({ users: myUsers }). Returns { app, users, activity, ... }.
function createTestApp(fakes = {}) {
  const models = { users: fakeUsers(), activity: fakeActivity(), ...fakes };
  const missing = MODEL_NAMES.filter((name) => !models[name]);
  if (missing.length > 0) {
    throw new Error(`tests/helpers/testApp.js has no fake for: ${missing.join(", ")}. Add one, so the tests don't use the real database.`);
  }
  return { app: createApp({ ...models, sessionSecret: "test-secret" }), ...models };
}

// A logged-in browser for one of the test accounts: "student", "staff" or "admin".
async function logInAs(app, role) {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/login").send({ email: ACCOUNTS[role].email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`Could not log in as ${role}: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

module.exports = { PASSWORD, ACCOUNTS, fakeUsers, fakeActivity, createTestApp, logInAs };

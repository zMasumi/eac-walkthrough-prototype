// Tests for registration (Trello card: "Build Login & Registration Pages + Auth API").
// Run them with: npm test. They keep users in a list instead of MySQL, so no database is needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createTestApp } = require("./helpers/testApp");

// Works like server/models/users.js, but keeps the users in an array.
function fakeUserStore() {
  const rows = [];
  const sameEmail = (a, b) => a.toLowerCase() === b.toLowerCase();
  const byId = (id) => rows.find((row) => row.id === id) || null;
  return {
    rows,
    async findUserByEmail(email) {
      return rows.find((row) => sameEmail(row.email, email)) || null;
    },
    async findUserById(id) {
      return byId(id);
    },
    async createUser({ fullName, email, passwordHash, enrolleeType, role }) {
      if (rows.some((row) => sameEmail(row.email, email))) {
        throw Object.assign(new Error("Duplicate entry"), { code: "ER_DUP_ENTRY" });
      }
      const id = rows.length + 1;
      rows.push({ id, full_name: fullName, email, password_hash: passwordHash, enrollee_type: enrolleeType, role, is_active: 1 });
      return id;
    },
    async recordLogin(id) {
      byId(id).last_login_at = new Date();
    }
  };
}

function newApp(users = fakeUserStore()) {
  const { app, activity } = createTestApp({ users });
  return { app, users, activity };
}

const valid = {
  fullName: "Juan Dela Cruz",
  email: "juan@example.com",
  password: "Secret123",
  enrolleeType: "transferee"
};

function register(agentOrRequest, body) {
  return agentOrRequest.post("/api/auth/register").send(body);
}

test("registration page has all the fields and a submit button", async () => {
  const res = await request(newApp().app).get("/register.html");

  assert.equal(res.status, 200);
  for (const id of ["fullName", "email", "password", "enrolleeType"]) {
    assert.match(res.text, new RegExp(`id="${id}"`), id);
  }
  for (const type of ["new", "transferee", "returnee"]) {
    assert.match(res.text, new RegExp(`<option value="${type}">`), type);
  }
  assert.match(res.text, /<button type="submit"/);
});

test("valid details create the account and log the user in", async () => {
  const agent = request.agent(newApp().app);

  const res = await register(agent, valid);
  assert.equal(res.status, 201);
  assert.deepEqual(res.body.user, {
    id: 1,
    fullName: "Juan Dela Cruz",
    email: "juan@example.com",
    enrolleeType: "transferee",
    role: "student"
  });

  const me = await agent.get("/api/auth/me");
  assert.equal(me.status, 200);
  assert.equal(me.body.user.enrolleeType, "transferee");
  await agent.get("/dashboard.html").expect(200);
});

test("the password is saved scrambled, never as plain text", async () => {
  const { app, users } = newApp();
  await register(request(app), valid).expect(201);

  const saved = users.rows[0];
  assert.notEqual(saved.password_hash, valid.password);
  assert.ok(bcrypt.compareSync(valid.password, saved.password_hash));
});

test("a new account can log in with its password", async () => {
  const { app } = newApp();
  await register(request(app), valid).expect(201);

  const res = await request(app).post("/api/auth/login").send({ email: valid.email, password: valid.password });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.fullName, "Juan Dela Cruz");
});

test("name and email are tidied up before saving", async () => {
  const { app, users } = newApp();
  await register(request(app), { ...valid, fullName: "  Juan Dela Cruz ", email: " Juan@Example.COM " }).expect(201);

  assert.equal(users.rows[0].full_name, "Juan Dela Cruz");
  assert.equal(users.rows[0].email, "juan@example.com");
});

test("an email that is already registered is refused", async () => {
  const { app, users } = newApp();
  await register(request(app), valid).expect(201);

  const res = await register(request(app), { ...valid, fullName: "Someone Else", email: "JUAN@example.com" });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "An account with this email already exists.");
  assert.equal(users.rows.length, 1);
});

test("two sign-ups with the same email at the same moment: the second is refused", async () => {
  const users = fakeUserStore();
  users.findUserByEmail = async () => null; // both checked before either was saved
  const { app } = newApp(users);

  await register(request(app), valid).expect(201);
  const res = await register(request(app), valid);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "An account with this email already exists.");
});

test("missing fields are refused", async () => {
  const { app, users } = newApp();
  const incomplete = [{}, { ...valid, fullName: "   " }];
  for (const field of Object.keys(valid)) {
    incomplete.push({ ...valid, [field]: "" });
  }

  for (const body of incomplete) {
    const res = await register(request(app), body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error, "Please fill in all fields.");
  }
  assert.equal(users.rows.length, 0);
});

test("each rule gives its own message", async () => {
  const { app, users } = newApp();
  const cases = [
    [{ email: "not-an-email" }, "Please enter a valid email address."],
    [{ email: "a".repeat(95) + "@x.com" }, "Email must be 100 characters or fewer."],
    [{ fullName: "J".repeat(101) }, "Full name must be 100 characters or fewer."],
    [{ password: "short12" }, "Password must be at least 8 characters."],
    [{ password: "x".repeat(73) }, "Password must be 72 characters or fewer."],
    [{ enrolleeType: "alumni" }, "Please choose an enrollee type."]
  ];

  for (const [change, message] of cases) {
    const res = await register(request(app), { ...valid, ...change });
    assert.equal(res.status, 400, message);
    assert.equal(res.body.error, message);
  }
  assert.equal(users.rows.length, 0);
});

test("values that are not text are refused", async () => {
  const res = await register(request(newApp().app), { ...valid, email: { $ne: "" }, enrolleeType: ["new"] });

  assert.equal(res.status, 400);
  assert.equal(res.body.error, "Please fill in all fields.");
});

test("signing up always makes a student account, whatever the form sends", async () => {
  const { app, users, activity } = newApp();

  const res = await register(request(app), { ...valid, role: "admin" });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, "student");
  assert.equal(users.rows[0].role, "student");
  assert.deepEqual(activity.entries.map(({ user_id, action, details }) => ({ user_id, action, details })), [
    { user_id: 1, action: "register", details: "transferee" }
  ]);
});

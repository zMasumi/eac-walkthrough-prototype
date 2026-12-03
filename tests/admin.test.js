// Tests for the admin pages (Trello card: "Admin: User Accounts & Usage Reports").
// Run them with: npm test
// Test accounts (tests/helpers/testApp.js): 1 student (new student), 2 staff, 3 admin.
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { createTestApp, logInAs } = require("./helpers/testApp");

async function admin() {
  const fakes = createTestApp();
  const agent = await logInAs(fakes.app, "admin");
  return { ...fakes, agent };
}

const accountChanges = (activity) => activity.entries.filter((e) => e.action === "account_changed").map((e) => e.details);
const newStaff = { fullName: "Ana Reyes", email: "Ana.Reyes@example.com", password: "Staff@2026", role: "staff", enrolleeType: "new" };

test("only admins can manage accounts and see the reports", async () => {
  const { app } = createTestApp();

  await request(app).get("/api/admin/users").expect(401);
  for (const role of ["student", "staff"]) {
    const agent = await logInAs(app, role);
    for (const path of ["/api/admin/users", "/api/admin/reports"]) {
      const res = await agent.get(path);
      assert.equal(res.status, 403, `${role} ${path}`);
    }
    for (const page of ["/users.html", "/reports.html"]) {
      const res = await agent.get(page);
      assert.equal(res.headers.location, "/dashboard.html", `${role} ${page}`);
    }
  }

  const agent = await logInAs(app, "admin");
  for (const path of ["/api/admin/users", "/api/admin/reports", "/users.html", "/reports.html"]) {
    await agent.get(path).expect(200);
  }
});

test("admins see every account, newest first, without passwords", async () => {
  const { agent } = await admin();

  const res = await agent.get("/api/admin/users");
  assert.deepEqual(res.body.users.map((user) => [user.full_name, user.role, user.enrollee_type, user.is_active]), [
    ["Test Admin", "admin", null, true],
    ["Test Staff", "staff", null, true],
    ["Test Student", "student", "new", true]
  ]);
  assert.ok(res.body.users.every((user) => !("password_hash" in user)));
});

test("admins can add staff and student accounts, which can then log in", async () => {
  const { app, agent, activity } = await admin();

  const staff = await agent.post("/api/admin/users").send(newStaff);
  assert.equal(staff.status, 201);
  const ana = staff.body.users[0];
  assert.deepEqual([ana.full_name, ana.email, ana.role, ana.enrollee_type], ["Ana Reyes", "ana.reyes@example.com", "staff", null]);

  const login = await request(app).post("/api/auth/login").send({ email: "ana.reyes@example.com", password: "Staff@2026" });
  assert.equal(login.body.user.role, "staff");

  const student = await agent.post("/api/admin/users")
    .send({ fullName: "Ben Cruz", email: "ben@example.com", password: "Student@1", role: "student", enrolleeType: "transferee" });
  assert.equal(student.status, 201);
  assert.equal(student.body.users[0].enrollee_type, "transferee");

  assert.deepEqual(accountChanges(activity), ['Added Staff account "Ana Reyes"', 'Added Transferee account "Ben Cruz"']);
});

test("new accounts are checked like the Register form", async () => {
  const { agent, users } = await admin();
  const cases = [
    [{ ...newStaff, fullName: " " }, 400, "Please enter the full name."],
    [{ ...newStaff, email: "ana" }, 400, "Please enter a valid email address."],
    [{ ...newStaff, password: undefined }, 400, "Please enter a password."],
    [{ ...newStaff, password: "short" }, 400, "Password must be at least 8 characters."],
    [{ ...newStaff, role: "teacher" }, 400, "Choose a role."],
    [{ ...newStaff, role: "student", enrolleeType: undefined }, 400, "Choose the student type."],
    [{ ...newStaff, email: "STAFF@example.com" }, 409, "An account with this email already exists."]
  ];

  for (const [body, status, message] of cases) {
    const res = await agent.post("/api/admin/users").send(body);
    assert.equal(res.status, status, message);
    assert.equal(res.body.error, message);
  }
  assert.equal(users.rows.length, 3);
});

test("admins can change roles and student types, and disable accounts", async () => {
  const { app, agent, activity } = await admin();
  const student = await logInAs(app, "student");

  // The change applies on the user's very next click.
  const promoted = await agent.put("/api/admin/users/1").send({ role: "staff", enrolleeType: "new", isActive: true });
  assert.deepEqual(promoted.body.users.find((user) => user.id === 1).enrollee_type, null);
  assert.equal((await student.get("/api/auth/me")).body.user.role, "staff");

  await agent.put("/api/admin/users/1").send({ role: "student", enrolleeType: "transferee", isActive: false }).expect(200);
  await student.get("/api/auth/me").expect(401);
  const refused = await request(app).post("/api/auth/login").send({ email: "student@example.com", password: "Test@1234" });
  assert.equal(refused.status, 403);

  await agent.put("/api/admin/users/1").send({ role: "student", enrolleeType: "transferee", isActive: true }).expect(200);
  await logInAs(app, "student");

  await agent.put("/api/admin/users/1").send({ role: "student", enrolleeType: "transferee", isActive: true }).expect(200);
  assert.deepEqual(accountChanges(activity), [
    'Account "Test Student" changed from New Student to Staff',
    'Account "Test Student" changed from Staff to Transferee and disabled',
    'Account "Test Student" enabled'
  ]);
});

test("admins can't change their own account, so there is always an admin", async () => {
  const { agent, users } = await admin();

  const res = await agent.put("/api/admin/users/3").send({ role: "student", enrolleeType: "new", isActive: false });
  assert.equal(res.status, 403);
  assert.equal(res.body.error, "You can't change your own account. Ask another admin to do it.");
  assert.equal(users.rows.find((user) => user.id === 3).role, "admin");
});

test("account changes are checked", async () => {
  const { agent } = await admin();
  const cases = [
    ["/api/admin/users/999", { role: "staff", isActive: true }, 404, "Account not found."],
    ["/api/admin/users/abc", { role: "staff", isActive: true }, 404, "Account not found."],
    ["/api/admin/users/2", { role: "student", isActive: true }, 400, "Choose the student type."],
    ["/api/admin/users/2", { role: "staff", isActive: "no" }, 400, "Say whether the account can log in."]
  ];

  for (const [path, body, status, message] of cases) {
    const res = await agent.put(path).send(body);
    assert.equal(res.status, status, message);
    assert.equal(res.body.error, message);
  }
});

test("the usage report counts what students do", async () => {
  const { app } = createTestApp();
  const student = await logInAs(app, "student");
  await student.put("/api/walkthrough/requirements/101").send({ checked: true });
  await student.put("/api/walkthrough/requirements/102").send({ checked: true });
  await student.post("/api/walkthrough/steps/11/complete").expect(200);
  const agent = await logInAs(app, "admin");

  const { body } = await agent.get("/api/admin/reports");
  assert.deepEqual(body.totals, { students: 1, loggedInThisWeek: 1, finished: 0, averageProgress: 33 });
  assert.deepEqual(body.stages, [
    { label: "Not started", count: 0 },
    { label: "On step 2", count: 1 },
    { label: "On step 3", count: 0 },
    { label: "Finished", count: 0 }
  ]);
  const today = body.daily[body.daily.length - 1];
  assert.deepEqual([today.logins, today.registrations, today.stepsCompleted], [2, 0, 1]);
  assert.deepEqual(body.recent.map((entry) => [entry.name, entry.action]), [
    ["Test Admin", "login"],
    ["Test Student", "step_completed"],
    ["Test Student", "login"]
  ]);
});

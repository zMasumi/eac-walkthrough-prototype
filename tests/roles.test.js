// Tests for user roles (Trello card: "Implement User Roles"). Run them with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const express = require("express");
const session = require("express-session");
const { requireRole, requireRolePage } = require("../server/middleware/requireLogin");
const { createTestApp, logInAs } = require("./helpers/testApp");

test("each account logs in with its role", async () => {
  const { app } = createTestApp();

  for (const role of ["student", "staff", "admin"]) {
    const agent = await logInAs(app, role);
    const me = await agent.get("/api/auth/me");
    assert.equal(me.body.user.role, role);
  }
});

test("staff and admin accounts have no enrollee type", async () => {
  const { app } = createTestApp();

  const agent = await logInAs(app, "staff");
  const me = await agent.get("/api/auth/me");
  assert.equal(me.body.user.enrolleeType, null);
});

test("when an admin changes someone's role, it applies on their next click", async () => {
  const { app, users } = createTestApp();
  const agent = await logInAs(app, "student");

  await users.updateUser(1, { role: "staff", enrolleeType: null, isActive: true });

  const me = await agent.get("/api/auth/me");
  assert.equal(me.body.user.role, "staff");
});

test("a disabled account is logged out on its next click", async () => {
  const { app, users } = createTestApp();
  const agent = await logInAs(app, "student");

  await users.updateUser(1, { role: "student", enrolleeType: "new", isActive: false });

  await agent.get("/api/auth/me").expect(401);
  const page = await agent.get("/dashboard.html");
  assert.equal(page.status, 302);
  assert.equal(page.headers.location, "/login.html");
});

// A tiny app with one page and one API route for staff and admins only.
function staffOnlyApp() {
  const app = express();
  app.use(session({ secret: "test-secret", resave: false, saveUninitialized: false }));
  app.post("/log-in-as/:role", (req, res) => {
    req.session.user = { id: 1, role: req.params.role };
    res.end();
  });
  app.get("/api/staff-only", requireRole("staff", "admin"), (req, res) => res.json({ ok: true }));
  app.get("/staff-only.html", requireRolePage("staff", "admin"), (req, res) => res.send("staff page"));
  return app;
}

test("API routes for some roles refuse everyone else", async () => {
  const app = staffOnlyApp();

  const visitor = await request(app).get("/api/staff-only");
  assert.equal(visitor.status, 401);
  assert.equal(visitor.body.error, "Please log in first.");

  const student = request.agent(app);
  await student.post("/log-in-as/student");
  const refused = await student.get("/api/staff-only");
  assert.equal(refused.status, 403);
  assert.equal(refused.body.error, "You don't have permission to do that.");

  for (const role of ["staff", "admin"]) {
    const agent = request.agent(app);
    await agent.post(`/log-in-as/${role}`);
    await agent.get("/api/staff-only").expect(200);
  }
});

test("pages for some roles send everyone else away", async () => {
  const app = staffOnlyApp();

  const visitor = await request(app).get("/staff-only.html");
  assert.equal(visitor.headers.location, "/login.html");

  const student = request.agent(app);
  await student.post("/log-in-as/student");
  const refused = await student.get("/staff-only.html");
  assert.equal(refused.headers.location, "/dashboard.html");

  const staff = request.agent(app);
  await staff.post("/log-in-as/staff");
  const allowed = await staff.get("/staff-only.html");
  assert.equal(allowed.text, "staff page");
});

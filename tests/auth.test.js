// Tests for the "Implement User Login" feature. Run them with: npm test
// They use a fake list of users instead of MySQL, so no database is needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../server/app");

const DEMO_PASSWORD = "Demo@1234";
const demoUser = {
  id: 1,
  full_name: "Demo Student",
  email: "demo@example.com",
  password_hash: bcrypt.hashSync(DEMO_PASSWORD, 4),
  enrollee_type: "new"
};

const fakeUsers = {
  async findUserByEmail(email) {
    return email.toLowerCase() === demoUser.email ? demoUser : null;
  }
};

function newApp() {
  return createApp({ users: fakeUsers, sessionSecret: "test-secret" });
}

function logIn(agentOrRequest, email, password) {
  return agentOrRequest.post("/api/auth/login").send({ email, password });
}

test("login page has an email field, a password field and a submit button", async () => {
  const res = await request(newApp()).get("/login.html");

  assert.equal(res.status, 200);
  assert.match(res.text, /<input type="email" id="email"/);
  assert.match(res.text, /<input type="password" id="password"/);
  assert.match(res.text, /<button type="submit"/);
});

test("correct email and password log the user in", async () => {
  const res = await logIn(request(newApp()), "demo@example.com", DEMO_PASSWORD);

  assert.equal(res.status, 200);
  assert.deepEqual(res.body.user, {
    id: 1,
    fullName: "Demo Student",
    email: "demo@example.com",
    enrolleeType: "new"
  });
  assert.match(res.headers["set-cookie"][0], /^eac\.sid=.*HttpOnly/);
});

test("wrong password gives an error and no session", async () => {
  const res = await logIn(request(newApp()), "demo@example.com", "wrong-password");

  assert.equal(res.status, 401);
  assert.equal(res.body.error, "Invalid email or password.");
  assert.equal(res.headers["set-cookie"], undefined);
});

test("unregistered email gives the same error as a wrong password", async () => {
  const res = await logIn(request(newApp()), "nobody@example.com", DEMO_PASSWORD);

  assert.equal(res.status, 401);
  assert.equal(res.body.error, "Invalid email or password.");
});

test("missing email or password is rejected", async () => {
  const app = newApp();
  const incomplete = [
    {},
    { email: "demo@example.com" },
    { password: DEMO_PASSWORD },
    { email: "   ", password: DEMO_PASSWORD },
    { email: "demo@example.com", password: "" }
  ];

  for (const body of incomplete) {
    const res = await request(app).post("/api/auth/login").send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error, "Please enter your email and password.");
  }
});

test("values that are not text are rejected", async () => {
  const res = await request(newApp())
    .post("/api/auth/login")
    .send({ email: { $ne: "" }, password: [DEMO_PASSWORD] });

  assert.equal(res.status, 400);
});

test("dashboard sends visitors who are not logged in to the login page", async () => {
  const app = newApp();

  for (const path of ["/", "/dashboard.html"]) {
    const res = await request(app).get(path);
    assert.equal(res.status, 302, path);
    assert.equal(res.headers.location, "/login.html");
  }
  await request(app).get("/api/auth/me").expect(401);
});

test("after logging in, the dashboard opens and shows who is logged in", async () => {
  const agent = request.agent(newApp());
  await logIn(agent, "demo@example.com", DEMO_PASSWORD).expect(200);

  const home = await agent.get("/");
  assert.equal(home.headers.location, "/dashboard.html");

  const dashboard = await agent.get("/dashboard.html");
  assert.equal(dashboard.status, 200);
  assert.match(dashboard.text, /<h1>Dashboard<\/h1>/);

  const me = await agent.get("/api/auth/me");
  assert.equal(me.status, 200);
  assert.equal(me.body.user.fullName, "Demo Student");
});

test("logging out ends the session", async () => {
  const agent = request.agent(newApp());
  await logIn(agent, "demo@example.com", DEMO_PASSWORD).expect(200);

  await agent.post("/api/auth/logout").expect(200);

  await agent.get("/api/auth/me").expect(401);
  const dashboard = await agent.get("/dashboard.html");
  assert.equal(dashboard.status, 302);
});

test("a database error gives a friendly message instead of crashing", async () => {
  const brokenUsers = {
    async findUserByEmail() {
      throw new Error("connect ECONNREFUSED");
    }
  };
  const app = createApp({ users: brokenUsers, sessionSecret: "test-secret" });

  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const res = await logIn(request(app), "demo@example.com", DEMO_PASSWORD);
    assert.equal(res.status, 500);
    assert.equal(res.body.error, "Something went wrong. Please try again later.");
  } finally {
    console.error = originalConsoleError;
  }
});

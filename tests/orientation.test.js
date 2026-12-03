// Tests for the Orientation Guide & FAQs API (Trello card: "Orientation Guide &
// Searchable FAQs", Fig 8). Run them with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { createTestApp } = require("./helpers/testApp");

const titles = (res) => res.body.map((item) => item.title);

test("anyone can read the orientation items, without logging in", async () => {
  const { app } = createTestApp();

  const res = await request(app).get("/api/orientation");
  assert.equal(res.status, 200);
  assert.deepEqual(titles(res), ["Registrar's Office", "Cashier & Finance", "Where do I go first?"]);
  assert.deepEqual(res.body[0], {
    id: 1,
    category: "office",
    title: "Registrar's Office",
    body: "About Registrar's Office.",
    location: "Main Building",
    hours: "Mon-Fri, 8:00 AM - 5:00 PM",
    audience: ["new"],
    keywords: "records tor"
  });
});

test("items hidden by staff are left out", async () => {
  const { app } = createTestApp();

  const res = await request(app).get("/api/orientation?category=policy");
  assert.deepEqual(res.body, []);
});

test("items can be filtered by category and searched", async () => {
  const { app } = createTestApp();

  assert.deepEqual(titles(await request(app).get("/api/orientation?category=office")), ["Registrar's Office", "Cashier & Finance"]);
  assert.deepEqual(titles(await request(app).get("/api/orientation?q=%20tuition%20")), ["Cashier & Finance"]);
  assert.deepEqual(titles(await request(app).get("/api/orientation?q=adviser&category=faq")), ["Where do I go first?"]);
  // An unknown category is ignored instead of hiding everything.
  assert.equal((await request(app).get("/api/orientation?category=games")).body.length, 3);
});

test("a database problem gives a friendly message", async () => {
  const { app } = createTestApp({
    orientation: { async listItems() { throw new Error("connect ECONNREFUSED"); } }
  });

  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const res = await request(app).get("/api/orientation");
    assert.equal(res.status, 500);
    assert.equal(res.body.error, "Something went wrong. Please try again later.");
  } finally {
    console.error = originalConsoleError;
  }
});

test("the orientation page opens for everyone and has the shared top bar", async () => {
  const { app } = createTestApp();

  const res = await request(app).get("/orientation.html");
  assert.equal(res.status, 200);
  assert.match(res.text, /<h1>Orientation Guide &amp; FAQs<\/h1>/);
  assert.match(res.text, /id="topbar"/);
});

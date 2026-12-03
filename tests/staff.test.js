// Tests for staff content management (Trello card: "Staff Content Management:
// Steps, Requirements & Orientation", Fig 9). Run them with: npm test
// Sample data (tests/helpers/testApp.js): new-student steps 11, 12, 13 and
// transferee step 21; orientation items 1-4 (item 3 is hidden).
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { createTestApp, logInAs } = require("./helpers/testApp");

async function staff(role = "staff") {
  const fakes = createTestApp();
  const agent = await logInAs(fakes.app, role);
  return { ...fakes, agent };
}

const stepTitles = (res) => res.body.steps.map((step) => step.title);
const newStep = { enrolleeType: "new", title: "Get your ID", instructions: "Go to the ID station.", office: "OSA", location: "Gym", hours: "Mon-Fri" };
const newItem = { category: "office", title: "Library", body: "Borrow books here.", location: "Main Building", hours: "Mon-Sat", audience: ["new", "returning"], keywords: "books", isActive: true };

test("only staff and admins can manage content", async () => {
  const { app } = createTestApp();

  await request(app).get("/api/staff/steps?type=new").expect(401);
  const student = await logInAs(app, "student");
  for (const path of ["/api/staff/steps?type=new", "/api/staff/orientation"]) {
    const res = await student.get(path);
    assert.equal(res.status, 403, path);
  }
  const page = await student.get("/staff.html");
  assert.equal(page.headers.location, "/dashboard.html");

  for (const role of ["staff", "admin"]) {
    const agent = await logInAs(app, role);
    await agent.get("/api/staff/steps?type=new").expect(200);
    await agent.get("/api/staff/orientation").expect(200);
    await agent.get("/staff.html").expect(200);
  }
});

test("staff see the steps and checklists of the student type they choose", async () => {
  const { agent } = await staff();

  const res = await agent.get("/api/staff/steps?type=new");
  assert.equal(res.body.enrolleeType, "new");
  assert.deepEqual(stepTitles(res), ["Submit documents", "Advising", "Official Registration"]);
  assert.deepEqual(res.body.steps[0].requirements.map((r) => r.label), ["Form 138", "PSA Birth Certificate"]);

  for (const path of ["/api/staff/steps", "/api/staff/steps?type=alumni"]) {
    const bad = await agent.get(path);
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error, "Choose a student type.");
  }
});

test("a new step goes at the end, and students see it right away", async () => {
  const { app, agent, activity } = await staff();

  const res = await agent.post("/api/staff/steps").send(newStep);
  assert.equal(res.status, 201);
  assert.deepEqual(stepTitles(res), ["Submit documents", "Advising", "Official Registration", "Get your ID"]);
  assert.equal(res.body.steps[3].office, "OSA");

  const student = await logInAs(app, "student");
  const walkthrough = await student.get("/api/walkthrough");
  assert.equal(walkthrough.body.steps[3].title, "Get your ID");
  assert.deepEqual(activity.entries.filter((e) => e.action === "content_changed").map((e) => e.details), [
    'Added step "Get your ID" (New Student)'
  ]);
});

test("a step needs a title and instructions, and long text is refused", async () => {
  const { agent, steps } = await staff();
  const cases = [
    [{ ...newStep, title: "  " }, "Please enter the title."],
    [{ ...newStep, instructions: undefined }, "Please enter the instructions."],
    [{ ...newStep, title: "T".repeat(121) }, "Title must be 120 characters or fewer."],
    [{ ...newStep, office: ["OSA"] }, "Office must be text."],
    [{ ...newStep, enrolleeType: "alumni" }, "Choose a student type."]
  ];

  for (const [body, message] of cases) {
    const res = await agent.post("/api/staff/steps").send(body);
    assert.equal(res.status, 400, message);
    assert.equal(res.body.error, message);
  }
  assert.equal(steps.rows.length, 4);
});

test("staff can edit and delete a step", async () => {
  const { agent } = await staff();

  const edited = await agent.put("/api/staff/steps/12").send({ ...newStep, title: "Advising & Enlistment", enrolleeType: "transferee" });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.enrolleeType, "new");
  assert.deepEqual(stepTitles(edited), ["Submit documents", "Advising & Enlistment", "Official Registration"]);

  const deleted = await agent.delete("/api/staff/steps/12");
  assert.deepEqual(stepTitles(deleted), ["Submit documents", "Official Registration"]);
  await agent.delete("/api/staff/steps/12").expect(404);
});

test("steps can be moved up and down", async () => {
  const { agent } = await staff();

  const up = await agent.post("/api/staff/steps/13/move").send({ direction: "up" });
  assert.deepEqual(stepTitles(up), ["Submit documents", "Official Registration", "Advising"]);

  const top = await agent.post("/api/staff/steps/11/move").send({ direction: "up" });
  assert.deepEqual(stepTitles(top), ["Submit documents", "Official Registration", "Advising"]);

  const bad = await agent.post("/api/staff/steps/11/move").send({ direction: "sideways" });
  assert.equal(bad.status, 400);
});

test("checklist items can be added, edited and deleted", async () => {
  const { agent } = await staff();
  const checklistOf = (res, stepId) => res.body.steps.find((step) => step.id === stepId).requirements.map((r) => r.label);

  const added = await agent.post("/api/staff/steps/12/requirements").send({ label: "Bring your curriculum checklist", details: "Printed" });
  assert.equal(added.status, 201);
  assert.deepEqual(checklistOf(added, 12), ["Meet your adviser", "Bring your curriculum checklist"]);

  const edited = await agent.put("/api/staff/requirements/103").send({ label: "Meet your department adviser", details: "" });
  assert.deepEqual(checklistOf(edited, 12), ["Meet your department adviser", "Bring your curriculum checklist"]);

  const deleted = await agent.delete("/api/staff/requirements/103");
  assert.deepEqual(checklistOf(deleted, 12), ["Bring your curriculum checklist"]);

  const empty = await agent.post("/api/staff/steps/12/requirements").send({ label: "" });
  assert.equal(empty.body.error, "Please enter the requirement.");
});

test("unknown steps, checklist items and orientation items give 'not found'", async () => {
  const { agent } = await staff();
  const cases = [
    [agent.put("/api/staff/steps/999").send(newStep), "Step not found."],
    [agent.post("/api/staff/steps/abc/move").send({ direction: "up" }), "Step not found."],
    [agent.put("/api/staff/requirements/999").send({ label: "x" }), "Requirement not found."],
    [agent.delete("/api/staff/orientation/999"), "Item not found."]
  ];

  for (const [pending, message] of cases) {
    const res = await pending;
    assert.equal(res.status, 404, message);
    assert.equal(res.body.error, message);
  }
});

test("staff see hidden orientation items, and can add, edit, hide and delete items", async () => {
  const { app, agent } = await staff("admin");
  const publicTitles = async () => (await request(app).get("/api/orientation")).body.map((item) => item.title);

  const all = await agent.get("/api/staff/orientation");
  assert.deepEqual(all.body.items.map((item) => [item.title, item.is_active]), [
    ["Registrar's Office", true], ["Cashier & Finance", true], ["Late enrollment", false], ["Where do I go first?", true]
  ]);

  const added = await agent.post("/api/staff/orientation").send(newItem);
  assert.equal(added.status, 201);
  assert.ok((await publicTitles()).includes("Library"));
  const library = added.body.items.find((item) => item.title === "Library");
  assert.deepEqual(library.audience, ["new", "returning"]);

  await agent.put(`/api/staff/orientation/${library.id}`).send({ ...newItem, isActive: false }).expect(200);
  assert.ok(!(await publicTitles()).includes("Library"));

  await agent.put("/api/staff/orientation/3").send({ ...newItem, category: "policy", title: "Late enrollment", isActive: true }).expect(200);
  assert.ok((await publicTitles()).includes("Late enrollment"));

  const deleted = await agent.delete(`/api/staff/orientation/${library.id}`);
  assert.ok(!deleted.body.items.some((item) => item.title === "Library"));
});

test("orientation items are checked before saving", async () => {
  const { agent, orientation } = await staff();
  const cases = [
    [{ ...newItem, category: "games" }, "Choose a category."],
    [{ ...newItem, audience: ["aliens"] }, "Choose who the item is for."],
    [{ ...newItem, audience: "new" }, "Choose who the item is for."],
    [{ ...newItem, body: "" }, "Please enter the description."],
    [{ ...newItem, isActive: "yes" }, "Say whether the item is shown."]
  ];

  for (const [body, message] of cases) {
    const res = await agent.post("/api/staff/orientation").send(body);
    assert.equal(res.status, 400, message);
    assert.equal(res.body.error, message);
  }
  assert.equal(orientation.rows.length, 4);
});

test("every change is saved for the admin's reports", async () => {
  const { agent, activity } = await staff();

  await agent.post("/api/staff/steps/12/requirements").send({ label: "Bring a pen" });
  await agent.post("/api/staff/steps/13/move").send({ direction: "up" });
  await agent.put("/api/staff/orientation/1").send({ ...newItem, title: "Registrar's Office", isActive: false });
  await agent.put("/api/staff/orientation/1").send({ ...newItem, title: "Registrar's Office", isActive: true });
  await agent.put("/api/staff/orientation/1").send({ ...newItem, title: "Registrar", isActive: true });
  await agent.delete("/api/staff/orientation/4");

  assert.deepEqual(activity.entries.filter((e) => e.action === "content_changed").map((e) => [e.user_id, e.details]), [
    [2, 'Added "Bring a pen" to step "Advising" (New Student)'],
    [2, 'Moved step "Official Registration" up (New Student)'],
    [2, `Hid orientation item "Registrar's Office"`],
    [2, `Showed orientation item "Registrar's Office"`],
    [2, 'Edited orientation item "Registrar"'],
    [2, 'Deleted orientation item "Where do I go first?"']
  ]);
});

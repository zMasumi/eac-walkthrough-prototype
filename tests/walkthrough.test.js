// Tests for the walkthrough and progress tracker (Trello card: "Step-by-Step
// Enrollment Walkthrough & Progress Tracker", Fig 7). Run them with: npm test
// The test student is a new student. Their steps (tests/helpers/testApp.js):
//   step 11 "Submit documents"       checklist 101, 102
//   step 12 "Advising"               checklist 103
//   step 13 "Official Registration"  no checklist
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { createTestApp, logInAs } = require("./helpers/testApp");

async function student() {
  const fakes = createTestApp();
  const agent = await logInAs(fakes.app, "student");
  return { ...fakes, agent };
}

const check = (agent, id, checked = true) => agent.put(`/api/walkthrough/requirements/${id}`).send({ checked });
const complete = (agent, stepId) => agent.post(`/api/walkthrough/steps/${stepId}/complete`);
const undo = (agent, stepId) => agent.delete(`/api/walkthrough/steps/${stepId}/complete`);
const statuses = (body) => body.steps.map((step) => step.status);

test("only students can use the walkthrough", async () => {
  const { app } = createTestApp();

  await request(app).get("/api/walkthrough").expect(401);
  const page = await request(app).get("/walkthrough.html");
  assert.equal(page.headers.location, "/login.html");

  for (const role of ["staff", "admin"]) {
    const agent = await logInAs(app, role);
    await agent.get("/api/walkthrough").expect(403);
    const redirected = await agent.get("/walkthrough.html");
    assert.equal(redirected.headers.location, "/dashboard.html", role);
  }

  const studentAgent = await logInAs(app, "student");
  const opened = await studentAgent.get("/walkthrough.html");
  assert.equal(opened.status, 200);
});

test("a student sees the steps for their student type, in order, with each step's details", async () => {
  const { agent } = await student();

  const res = await agent.get("/api/walkthrough");
  assert.equal(res.status, 200);
  assert.equal(res.body.enrolleeType, "new");
  assert.deepEqual(res.body.steps.map((step) => [step.number, step.title]), [
    [1, "Submit documents"], [2, "Advising"], [3, "Official Registration"]
  ]);
  const first = res.body.steps[0];
  assert.equal(first.office, "Registrar's Office");
  assert.equal(first.location, "Main Building");
  assert.equal(first.hours, "Mon-Fri, 8:00 AM - 5:00 PM");
  assert.equal(first.instructions, "Instructions for Submit documents.");
  assert.deepEqual(first.requirements.map((r) => [r.label, r.checked]), [["Form 138", false], ["PSA Birth Certificate", false]]);
});

test("at the start, the first step is current and progress is 0%", async () => {
  const { agent } = await student();

  const res = await agent.get("/api/walkthrough");
  assert.deepEqual(statuses(res.body), ["current", "remaining", "remaining"]);
  assert.deepEqual(res.body.progress, { completed: 0, total: 3, percent: 0 });
  assert.equal(res.body.currentStepId, 11);
  assert.equal(res.body.resumeStepId, 11);
});

test("checked requirements are saved and can be unchecked", async () => {
  const { agent, progress } = await student();

  const res = await check(agent, 101);
  assert.equal(res.status, 200);
  assert.equal(res.body.steps[0].requirements[0].checked, true);
  assert.deepEqual(progress.checked, [{ userId: 1, requirementId: 101 }]);

  const reloaded = await agent.get("/api/walkthrough");
  assert.equal(reloaded.body.steps[0].requirements[0].checked, true);

  const unchecked = await check(agent, 101, false);
  assert.equal(unchecked.body.steps[0].requirements[0].checked, false);
});

test("a step can't be marked done until its whole checklist is checked", async () => {
  const { agent } = await student();
  await check(agent, 101);

  const res = await complete(agent, 11);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Check off everything in this step's checklist first.");
});

test("marking a step done moves the student to the next step and updates the progress", async () => {
  const { agent, activity } = await student();
  await check(agent, 101);
  await check(agent, 102);

  const res = await complete(agent, 11);
  assert.equal(res.status, 200);
  assert.deepEqual(statuses(res.body), ["completed", "current", "remaining"]);
  assert.deepEqual(res.body.progress, { completed: 1, total: 3, percent: 33 });
  assert.equal(res.body.currentStepId, 12);
  assert.ok(res.body.steps[0].completedAt);
  assert.deepEqual(activity.entries.filter((e) => e.action === "step_completed").map((e) => e.details), [
    "Step 1: Submit documents"
  ]);
});

test("steps are done in order", async () => {
  const { agent } = await student();
  await check(agent, 103);

  const res = await complete(agent, 12);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Finish the earlier steps first.");
});

test("a finished step's checklist is locked until the step is undone", async () => {
  const { agent } = await student();
  await check(agent, 101);
  await check(agent, 102);
  await complete(agent, 11).expect(200);

  const locked = await check(agent, 101, false);
  assert.equal(locked.status, 409);
  assert.equal(locked.body.error, "This step is already done. Undo it first to change its checklist.");

  const undone = await undo(agent, 11);
  assert.equal(undone.status, 200);
  assert.deepEqual(statuses(undone.body), ["current", "remaining", "remaining"]);
  await check(agent, 101, false).expect(200);
});

test("only the last finished step can be undone", async () => {
  const { agent } = await student();
  for (const id of [101, 102, 103]) await check(agent, id);
  await complete(agent, 11).expect(200);
  await complete(agent, 12).expect(200);

  const res = await undo(agent, 11);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Undo the later steps first.");

  await undo(agent, 12).expect(200);
  await undo(agent, 11).expect(200);
});

test("finishing every step gives 100% and no current step", async () => {
  const { agent } = await student();
  for (const id of [101, 102, 103]) await check(agent, id);
  for (const id of [11, 12, 13]) await complete(agent, id).expect(200);

  const res = await agent.get("/api/walkthrough");
  assert.deepEqual(statuses(res.body), ["completed", "completed", "completed"]);
  assert.deepEqual(res.body.progress, { completed: 3, total: 3, percent: 100 });
  assert.equal(res.body.currentStepId, null);
  assert.equal(res.body.resumeStepId, 13);
});

test("going back to an earlier step keeps the progress, and the student continues where they left off", async () => {
  const { app, agent } = await student();
  await check(agent, 101);
  await check(agent, 102);
  await complete(agent, 11).expect(200);
  await check(agent, 103);

  const back = await agent.put("/api/walkthrough/position").send({ stepId: 11 });
  assert.equal(back.status, 200);
  assert.equal(back.body.resumeStepId, 11);
  assert.deepEqual(statuses(back.body), ["completed", "current", "remaining"]);
  assert.equal(back.body.steps[1].requirements[0].checked, true);

  // Log in again later: the walkthrough opens at the same step.
  const later = await logInAs(app, "student");
  const res = await later.get("/api/walkthrough");
  assert.equal(res.body.resumeStepId, 11);
});

test("steps and requirements of other student types can't be used", async () => {
  const { agent } = await student();

  for (const res of [await check(agent, 201), await check(agent, 999), await check(agent, "abc")]) {
    assert.equal(res.status, 404);
    assert.equal(res.body.error, "Requirement not found.");
  }
  for (const res of [await complete(agent, 21), await undo(agent, 21), await agent.put("/api/walkthrough/position").send({ stepId: 21 })]) {
    assert.equal(res.status, 404);
    assert.equal(res.body.error, "Step not found.");
  }
});

test("a checklist answer must be true or false", async () => {
  const { agent } = await student();

  for (const body of [{}, { checked: "yes" }, { checked: 1 }]) {
    const res = await agent.put("/api/walkthrough/requirements/101").send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error, "Say whether the requirement is checked.");
  }
});

test("a student type with no steps yet shows an empty walkthrough", async () => {
  const fakes = createTestApp();
  fakes.users.rows[0].enrollee_type = "returnee";
  const agent = await logInAs(fakes.app, "student");

  const res = await agent.get("/api/walkthrough");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.steps, []);
  assert.deepEqual(res.body.progress, { completed: 0, total: 0, percent: 0 });
  assert.equal(res.body.resumeStepId, null);
});

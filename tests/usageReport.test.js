// Tests for the math behind the admin's Usage Reports (server/usageReport.js).
// They give it made-up numbers instead of reading the database. Run them with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildUsageReport } = require("../server/usageReport");

// New students have steps 11, 12 and 13; transferees have step 21; returnees have none yet.
const steps = [
  { id: 11, enrollee_type: "new" }, { id: 12, enrollee_type: "new" }, { id: 13, enrollee_type: "new" },
  { id: 21, enrollee_type: "transferee" }
];
const student = (id, enrollee_type, extra = {}) => ({ id, enrollee_type, is_active: 1, logged_in_this_week: 0, ...extra });
const students = [
  student(1, "new", { logged_in_this_week: 1 }),        // did steps 1 and 2 of 3: on step 3
  student(2, "new"),                                    // nothing done yet
  student(3, "transferee", { logged_in_this_week: 1 }), // did their only step: finished
  student(4, "returnee", { is_active: 0 }),             // disabled: not counted anywhere
  student(5, "returnee")                                // returnees have no steps yet
];
const completed = [
  { user_id: 1, step_id: 11 }, { user_id: 1, step_id: 12 },
  { user_id: 3, step_id: 21 },
  { user_id: 4, step_id: 21 }
];

function report(extra = {}) {
  return buildUsageReport({ today: "2026-03-02", students, steps, completed, daily: [], recent: [], ...extra });
}

test("totals count only the students who can log in", () => {
  assert.deepEqual(report().totals, {
    students: 4,
    loggedInThisWeek: 2,
    finished: 1,
    averageProgress: 42 // (67% + 0% + 100% + 0%) / 4
  });
});

test("students are counted by type", () => {
  assert.deepEqual(report().byType, [
    { type: "new", label: "New Student", count: 2 },
    { type: "transferee", label: "Transferee", count: 1 },
    { type: "returnee", label: "Returnee", count: 1 }
  ]);
});

test("each student is at exactly one stage, so the stages add up to the total", () => {
  const { stages, totals } = report();

  assert.deepEqual(stages, [
    { label: "Not started", count: 2 },
    { label: "On step 2", count: 0 },
    { label: "On step 3", count: 1 },
    { label: "Finished", count: 1 }
  ]);
  assert.equal(stages.reduce((sum, stage) => sum + stage.count, 0), totals.students);
});

test("'On step 1' only shows when someone has done later steps but not the first", () => {
  // Staff moved step 13 to the top, after student 1 had done steps 11 and 12.
  const moved = [steps[2], steps[0], steps[1], steps[3]];
  const labels = report({ steps: moved }).stages.map((stage) => `${stage.label}: ${stage.count}`);

  assert.deepEqual(labels, ["Not started: 2", "On step 1: 1", "On step 2: 0", "On step 3: 0", "Finished: 1"]);
});

test("the daily numbers cover the last 14 days, oldest first, with empty days as 0", () => {
  const daily = report({
    daily: [
      { day: "2026-03-02", action: "login", count: 5 },
      { day: "2026-03-02", action: "step_completed", count: "2" },
      { day: "2026-02-28", action: "register", count: 1 },
      { day: "2026-02-16", action: "login", count: 9 } // 15 days ago: not shown
    ]
  }).daily;

  assert.equal(daily.length, 14);
  assert.equal(daily[0].day, "2026-02-17");
  assert.deepEqual(daily.slice(-3), [
    { day: "2026-02-28", logins: 0, registrations: 1, stepsCompleted: 0 },
    { day: "2026-03-01", logins: 0, registrations: 0, stepsCompleted: 0 },
    { day: "2026-03-02", logins: 5, registrations: 0, stepsCompleted: 2 }
  ]);
});

test("recent activity shows who did what, even for deleted accounts", () => {
  const at = new Date("2026-03-02T09:30:00");
  const { recent } = report({
    recent: [
      { id: 8, action: "login", details: "", created_at: at, full_name: "Maria Santos", role: "student" },
      { id: 7, action: "register", details: "new", created_at: at, full_name: null, role: null }
    ]
  });

  assert.deepEqual(recent, [
    { id: 8, at, name: "Maria Santos", role: "student", action: "login", details: "" },
    { id: 7, at, name: "Deleted account", role: null, action: "register", details: "new" }
  ]);
});

test("with no students yet, every number is 0", () => {
  const empty = report({ students: [], completed: [] });

  assert.deepEqual(empty.totals, { students: 0, loggedInThisWeek: 0, finished: 0, averageProgress: 0 });
  assert.ok(empty.stages.every((stage) => stage.count === 0));
});

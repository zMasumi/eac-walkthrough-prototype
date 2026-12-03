// Turns the raw numbers from server/models/reports.js into the admin's Usage
// Reports. Kept apart from the database, so tests/usageReport.test.js can
// check the math on its own. Only accounts that can log in count as students.
const TYPE_NAMES = { new: "New Student", transferee: "Transferee", returnee: "Returnee" };
const DAYS_SHOWN = 14;

function buildUsageReport({ today, students, steps, completed, daily, recent }) {
  const activeStudents = students.filter((student) => student.is_active);
  const progress = activeStudents.map((student) => studentProgress(student, steps, completed));
  const finished = progress.filter(isFinished).length;

  return {
    totals: {
      students: activeStudents.length,
      loggedInThisWeek: activeStudents.filter((student) => student.logged_in_this_week).length,
      finished,
      // The average of the students' progress bars (steps done / all their steps).
      averageProgress: progress.length > 0
        ? Math.round(progress.reduce((sum, p) => sum + percentDone(p), 0) / progress.length)
        : 0
    },
    byType: Object.entries(TYPE_NAMES).map(([type, label]) => ({
      type, label, count: activeStudents.filter((student) => student.enrollee_type === type).length
    })),
    stages: stagesOf(progress),
    daily: lastDays(today, DAYS_SHOWN).map((day) => ({
      day,
      logins: countOn(daily, day, "login"),
      registrations: countOn(daily, day, "register"),
      stepsCompleted: countOn(daily, day, "step_completed")
    })),
    recent: recent.map((row) => ({
      id: row.id,
      at: row.created_at,
      name: row.full_name || "Deleted account",
      role: row.role || null,
      action: row.action,
      details: row.details
    }))
  };
}

// How far one student is: steps done, and the index of their current step
// (the first one not done, as on the walkthrough page), or -1 when all are done.
// A student type with no steps yet has total 0: those students are "Not started".
function studentProgress(student, steps, completed) {
  const myStepIds = steps.filter((step) => step.enrollee_type === student.enrollee_type).map((step) => step.id);
  const done = new Set(completed.filter((row) => row.user_id === student.id).map((row) => row.step_id));
  return {
    total: myStepIds.length,
    completedCount: myStepIds.filter((id) => done.has(id)).length,
    currentIndex: myStepIds.findIndex((id) => !done.has(id))
  };
}

const isFinished = (p) => p.total > 0 && p.currentIndex === -1;
const percentDone = (p) => (p.total > 0 ? (p.completedCount / p.total) * 100 : 0);

// Where the students are: not started, on step 2, ..., finished. Every active
// student is in exactly one of them, so the counts add up to the total.
function stagesOf(progress) {
  const stageOf = (p) => {
    if (isFinished(p)) return "Finished";
    if (p.completedCount === 0) return "Not started";
    return `On step ${p.currentIndex + 1}`;
  };
  const count = (label) => progress.filter((p) => stageOf(p) === label).length;
  const mostSteps = Math.max(0, ...progress.map((p) => p.total));

  const stages = [{ label: "Not started", count: count("Not started") }];
  for (let number = 1; number <= mostSteps; number += 1) {
    // "On step 1" with steps done only happens when staff move a later step
    // to the top, so it is shown only then.
    if (number === 1 && count("On step 1") === 0) continue;
    stages.push({ label: `On step ${number}`, count: count(`On step ${number}`) });
  }
  stages.push({ label: "Finished", count: count("Finished") });
  return stages;
}

// The last `count` days up to today, oldest first, as "2026-12-04" text.
function lastDays(today, count) {
  const days = [];
  for (let back = count - 1; back >= 0; back -= 1) {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - back);
    days.push(date.toISOString().slice(0, 10));
  }
  return days;
}

function countOn(daily, day, action) {
  const row = daily.find((r) => r.day === day && r.action === action);
  return row ? Number(row.count) : 0;
}

module.exports = { buildUsageReport };

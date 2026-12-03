// Database queries for each student's walkthrough progress: completed steps,
// checked requirements and the step they looked at last (see database/walkthrough.sql).
const { pool } = require("../db");

// Everything one student has done so far.
async function getProgress(userId) {
  const [completed] = await pool.execute(
    "SELECT step_id, completed_at FROM student_step_progress WHERE user_id = ?",
    [userId]
  );
  const [checked] = await pool.execute(
    "SELECT requirement_id FROM student_requirement_checks WHERE user_id = ?",
    [userId]
  );
  const [last] = await pool.execute("SELECT step_id FROM student_last_step WHERE user_id = ?", [userId]);

  return {
    completed: completed.map((row) => ({ stepId: row.step_id, completedAt: row.completed_at })),
    checked: checked.map((row) => row.requirement_id),
    lastStepId: last.length > 0 ? last[0].step_id : null
  };
}

async function setRequirementChecked(userId, requirementId, checked) {
  if (checked) {
    await pool.execute(
      "INSERT IGNORE INTO student_requirement_checks (user_id, requirement_id) VALUES (?, ?)",
      [userId, requirementId]
    );
  } else {
    await pool.execute(
      "DELETE FROM student_requirement_checks WHERE user_id = ? AND requirement_id = ?",
      [userId, requirementId]
    );
  }
}

async function setStepCompleted(userId, stepId, completed) {
  if (completed) {
    await pool.execute("INSERT IGNORE INTO student_step_progress (user_id, step_id) VALUES (?, ?)", [userId, stepId]);
  } else {
    await pool.execute("DELETE FROM student_step_progress WHERE user_id = ? AND step_id = ?", [userId, stepId]);
  }
}

async function saveLastStep(userId, stepId) {
  await pool.execute(
    "INSERT INTO student_last_step (user_id, step_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE step_id = ?",
    [userId, stepId, stepId]
  );
}

module.exports = { getProgress, setRequirementChecked, setStepCompleted, saveLastStep };

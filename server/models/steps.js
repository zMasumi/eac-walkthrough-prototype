// Database queries for the enrollment steps and their requirements
// (see database/walkthrough.sql).
const { pool } = require("../db");

const STEP_COLUMNS = "id, enrollee_type, step_order, title, instructions, office, location, hours";
const REQUIREMENT_COLUMNS = "id, step_id, label, details, sort_order";

// The steps for one student type, in order, each with its requirements.
async function getSteps(enrolleeType) {
  const [steps] = await pool.execute(
    `SELECT ${STEP_COLUMNS} FROM enrollment_steps WHERE enrollee_type = ? ORDER BY step_order, id`,
    [enrolleeType]
  );
  if (steps.length === 0) return [];

  // pool.query (not execute) because it fills in the list for IN (?).
  const [requirements] = await pool.query(
    `SELECT ${REQUIREMENT_COLUMNS} FROM enrollment_requirements WHERE step_id IN (?) ORDER BY sort_order, id`,
    [steps.map((step) => step.id)]
  );
  return steps.map((step) => ({
    ...step,
    requirements: requirements.filter((requirement) => requirement.step_id === step.id)
  }));
}

module.exports = { getSteps };

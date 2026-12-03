// Database queries for the enrollment steps and their requirements
// (see database/walkthrough.sql). Students read them; staff change them.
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

async function getStep(id) {
  const [rows] = await pool.execute(`SELECT ${STEP_COLUMNS} FROM enrollment_steps WHERE id = ?`, [id]);
  return rows[0] || null;
}

// Adds a step after the last step of its student type. Returns its id.
async function createStep({ enrolleeType, title, instructions, office, location, hours }) {
  const [result] = await pool.execute(
    `INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours)
     SELECT ?, COALESCE(MAX(step_order), 0) + 1, ?, ?, ?, ?, ? FROM enrollment_steps WHERE enrollee_type = ?`,
    [enrolleeType, title, instructions, office, location, hours, enrolleeType]
  );
  return result.insertId;
}

async function updateStep(id, { title, instructions, office, location, hours }) {
  await pool.execute(
    "UPDATE enrollment_steps SET title = ?, instructions = ?, office = ?, location = ?, hours = ? WHERE id = ?",
    [title, instructions, office, location, hours, id]
  );
}

// Also deletes the step's requirements and the students' progress on it (ON DELETE CASCADE).
async function deleteStep(id) {
  await pool.execute("DELETE FROM enrollment_steps WHERE id = ?", [id]);
}

// Swaps a step with the one before it ("up") or after it ("down"), then
// numbers the steps of that student type 1, 2, 3 ... again.
async function moveStep(id, direction) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[step]] = await connection.execute("SELECT enrollee_type FROM enrollment_steps WHERE id = ?", [id]);
    if (!step) {
      await connection.commit();
      return;
    }
    const [rows] = await connection.execute(
      "SELECT id FROM enrollment_steps WHERE enrollee_type = ? ORDER BY step_order, id FOR UPDATE",
      [step.enrollee_type]
    );
    const ids = rows.map((row) => row.id);
    const from = ids.indexOf(id);
    const to = direction === "up" ? from - 1 : from + 1;
    if (to >= 0 && to < ids.length) {
      [ids[from], ids[to]] = [ids[to], ids[from]];
      for (const [index, stepId] of ids.entries()) {
        await connection.execute("UPDATE enrollment_steps SET step_order = ? WHERE id = ?", [index + 1, stepId]);
      }
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getRequirement(id) {
  const [rows] = await pool.execute(`SELECT ${REQUIREMENT_COLUMNS} FROM enrollment_requirements WHERE id = ?`, [id]);
  return rows[0] || null;
}

// Adds a requirement at the end of a step's checklist. Returns its id.
async function createRequirement(stepId, { label, details }) {
  const [result] = await pool.execute(
    `INSERT INTO enrollment_requirements (step_id, label, details, sort_order)
     SELECT ?, ?, ?, COALESCE(MAX(sort_order), 0) + 1 FROM enrollment_requirements WHERE step_id = ?`,
    [stepId, label, details, stepId]
  );
  return result.insertId;
}

async function updateRequirement(id, { label, details }) {
  await pool.execute("UPDATE enrollment_requirements SET label = ?, details = ? WHERE id = ?", [label, details, id]);
}

async function deleteRequirement(id) {
  await pool.execute("DELETE FROM enrollment_requirements WHERE id = ?", [id]);
}

module.exports = {
  getSteps, getStep, createStep, updateStep, deleteStep, moveStep,
  getRequirement, createRequirement, updateRequirement, deleteRequirement
};

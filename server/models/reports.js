// Database queries for the admin's Usage Reports page. They only collect the
// raw numbers; server/usageReport.js turns them into the report.
const { pool } = require("../db");

async function getReportData() {
  // Dates come back as "2026-12-04" text, in the database's time zone, so
  // "today" and the activity days always agree.
  const [[{ today }]] = await pool.query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today");

  const [students] = await pool.query(
    `SELECT id, enrollee_type, is_active,
            (last_login_at >= NOW() - INTERVAL 7 DAY) AS logged_in_this_week
       FROM users
      WHERE role = 'student'`
  );
  const [steps] = await pool.query("SELECT id, enrollee_type FROM enrollment_steps ORDER BY enrollee_type, step_order, id");
  const [completed] = await pool.query("SELECT user_id, step_id FROM student_step_progress");

  // How many of each action happened on each of the last 14 days.
  const [daily] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, action, COUNT(*) AS count
       FROM activity_log
      WHERE created_at >= CURDATE() - INTERVAL 13 DAY
      GROUP BY day, action`
  );

  const [recent] = await pool.query(
    `SELECT a.id, a.action, a.details, a.created_at, u.full_name, u.role
       FROM activity_log a
       LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.id DESC
      LIMIT 15`
  );

  return { today, students, steps, completed, daily, recent };
}

module.exports = { getReportData };

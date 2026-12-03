// Saves what happens in the system to the activity_log table (see
// database/activity.sql), for the admin's usage reports.
const { pool, describeError } = require("../db");

// Saving activity must never stop the user's real action, so a failure here
// is only written to the server's console.
async function log(userId, action, details = "") {
  try {
    await pool.execute(
      "INSERT INTO activity_log (user_id, action, details) VALUES (?, ?, ?)",
      [userId || null, action, String(details).slice(0, 255)]
    );
  } catch (err) {
    console.error(`Could not save the "${action}" activity: ${describeError(err)}`);
  }
}

module.exports = { log };

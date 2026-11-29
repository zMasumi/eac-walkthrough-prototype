// Database queries for the users table (see database/users.sql).
const { pool } = require("../db");

// Returns the user with this email, or null if there is none.
async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    "SELECT id, full_name, email, password_hash, enrollee_type FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

// Saves a new user and returns their id. The password must already be hashed.
async function createUser({ fullName, email, passwordHash, enrolleeType }) {
  const [result] = await pool.execute(
    "INSERT INTO users (full_name, email, password_hash, enrollee_type) VALUES (?, ?, ?, ?)",
    [fullName, email, passwordHash, enrolleeType]
  );
  return result.insertId;
}

module.exports = { findUserByEmail, createUser };

// Database queries for the users table (see database/users.sql).
const { pool } = require("../db");

// Returns the user with this email (with the password hash, for logging in), or null.
async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    "SELECT id, full_name, email, password_hash, enrollee_type, role, is_active FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

// Returns the user with this id (without the password hash), or null.
async function findUserById(id) {
  const [rows] = await pool.execute(
    "SELECT id, full_name, email, enrollee_type, role, is_active FROM users WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
}

// Saves a new user and returns their id. The password must already be hashed.
async function createUser({ fullName, email, passwordHash, enrolleeType, role = "student" }) {
  const [result] = await pool.execute(
    "INSERT INTO users (full_name, email, password_hash, enrollee_type, role) VALUES (?, ?, ?, ?, ?)",
    [fullName, email, passwordHash, enrolleeType || null, role]
  );
  return result.insertId;
}

// Remembers when the user last logged in (shown on the User Accounts page).
async function recordLogin(id) {
  await pool.execute("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
}

// Every account, newest first, for the admin's User Accounts page.
async function listUsers() {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, enrollee_type, role, is_active, created_at, last_login_at
       FROM users
      ORDER BY created_at DESC, id DESC`
  );
  return rows;
}

// Changes an account's role, student type and active/disabled status.
async function updateUser(id, { role, enrolleeType, isActive }) {
  await pool.execute(
    "UPDATE users SET role = ?, enrollee_type = ?, is_active = ? WHERE id = ?",
    [role, enrolleeType || null, isActive ? 1 : 0, id]
  );
}

module.exports = { findUserByEmail, findUserById, createUser, recordLogin, listUsers, updateUser };

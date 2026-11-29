// MySQL connection pool shared by the whole server.
// The settings come from the .env file (see .env.example).
const mysql = require("mysql2/promise");

const config = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "eac_enrollment"
};

const pool = mysql.createPool({
  ...config,
  waitForConnections: true,
  connectionLimit: 10
});

// A readable reason for a database error. Connection errors can have an empty
// message (when both the IPv6 and IPv4 addresses of "localhost" fail), so this
// falls back to the errors inside it.
function describeError(err) {
  return err.message || (err.errors || []).map((e) => e.message).join(", ") || err.code || String(err);
}

module.exports = { pool, config, describeError };

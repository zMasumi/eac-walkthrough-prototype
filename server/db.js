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

module.exports = { pool, config };

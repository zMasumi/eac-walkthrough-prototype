// Creates the database, its tables and the demo account: npm run db:setup
// Uses the DB_ settings from .env. Safe to run again: tables and rows that
// already exist are left as they are.
const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mysql = require("mysql2/promise");
const db = require("../server/db");

// SQL files to run, in this order. When you add a table, put its
// CREATE TABLE IF NOT EXISTS in a new .sql file here and add it to this list.
const SQL_FILES = ["users.sql", "seed_demo_user.sql"];

async function setUpDatabase() {
  const { host, port, user, password, database } = db.config;

  // Connect without choosing a database, because it may not exist yet.
  const connection = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(database)} CHARACTER SET utf8mb4`);
    await connection.query(`USE ${mysql.escapeId(database)}`);

    for (const file of SQL_FILES) {
      await connection.query(fs.readFileSync(path.join(__dirname, file), "utf8"));
      console.log(`Ran database/${file}`);
    }
  } finally {
    await connection.end();
  }

  console.log(`Database "${database}" is ready. Demo login: demo@example.com / Demo@1234`);
}

setUpDatabase()
  .catch((err) => {
    console.error(`Database setup failed: ${db.describeError(err)}`);
    if (err.code === "ECONNREFUSED") {
      console.error("Is MySQL running? (In XAMPP, click Start next to MySQL.)");
    }
    if (err.code === "ER_ACCESS_DENIED_ERROR" || err.code === "ER_DBACCESS_DENIED_ERROR") {
      console.error("Check DB_USER and DB_PASSWORD in your .env file.");
    }
    process.exitCode = 1;
  })
  .finally(() => db.pool.end());

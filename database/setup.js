// Creates the database, its tables and the demo data: npm run db:setup
// Uses the DB_ settings from .env. Safe to run again: tables and rows that
// already exist are left as they are, so it never undoes what staff changed.
const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mysql = require("mysql2/promise");
const db = require("../server/db");

// 1. Tables, in this order (a table comes after the tables it refers to).
//    When you add a table, put its CREATE TABLE IF NOT EXISTS in a new .sql
//    file in this folder and add the file name here.
const TABLE_FILES = ["users.sql", "activity.sql", "walkthrough.sql", "orientation_faqs.sql"];

// 2. Columns added to a table after it was first made. A database that was set
//    up with an older version of this project gets them here. A new database
//    already has them from step 1.
const NEW_COLUMNS = [
  { table: "users", column: "role", definition: "ENUM('student','staff','admin') NOT NULL DEFAULT 'student' AFTER enrollee_type" },
  { table: "users", column: "is_active", definition: "TINYINT(1) NOT NULL DEFAULT 1 AFTER role" },
  { table: "users", column: "last_login_at", definition: "TIMESTAMP NULL DEFAULT NULL AFTER created_at" }
];

// 3. Demo accounts and starter content. A file with "onlyIfEmpty" fills its
//    table only the first time, so running setup again never brings back
//    content that staff edited or deleted.
const DATA_FILES = [
  { file: "seed_demo_user.sql" },
  { file: "seed_walkthrough.sql", onlyIfEmpty: "enrollment_steps" },
  { file: "seed_orientation.sql", onlyIfEmpty: "orientation_items" }
];

async function setUpDatabase() {
  const { host, port, user, password, database } = db.config;

  // Connect without choosing a database, because it may not exist yet.
  const connection = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(database)} CHARACTER SET utf8mb4`);
    await connection.query(`USE ${mysql.escapeId(database)}`);

    for (const file of TABLE_FILES) {
      await runFile(connection, file);
    }

    await upgradeOldTables(connection, database);

    for (const { file, onlyIfEmpty } of DATA_FILES) {
      if (onlyIfEmpty && (await hasRows(connection, onlyIfEmpty))) {
        console.log(`Skipped database/${file} (${onlyIfEmpty} already has content)`);
        continue;
      }
      await runFile(connection, file);
    }
  } finally {
    await connection.end();
  }

  console.log(`Database "${database}" is ready. Demo logins:`);
  console.log("  Student: demo@example.com  / Demo@1234");
  console.log("  Staff:   staff@example.com / Staff@1234");
  console.log("  Admin:   admin@example.com / Admin@1234");
}

async function runFile(connection, file) {
  await connection.query(fs.readFileSync(path.join(__dirname, file), "utf8"));
  console.log(`Ran database/${file}`);
}

async function upgradeOldTables(connection, database) {
  for (const { table, column, definition } of NEW_COLUMNS) {
    const [rows] = await connection.query(
      "SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?",
      [database, table, column]
    );
    if (rows.length === 0) {
      await connection.query(`ALTER TABLE ${mysql.escapeId(table)} ADD COLUMN ${mysql.escapeId(column)} ${definition}`);
      console.log(`Added the ${column} column to ${table}`);
    }
  }

  // Staff and admin accounts have no student type, so enrollee_type may be empty now.
  const [[enrolleeType]] = await connection.query(
    "SELECT IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'enrollee_type'",
    [database]
  );
  if (enrolleeType && enrolleeType.IS_NULLABLE === "NO") {
    await connection.query("ALTER TABLE users MODIFY enrollee_type ENUM('new','transferee','returnee') NULL");
    console.log("Let users.enrollee_type be empty (for staff and admin accounts)");
  }
}

async function hasRows(connection, table) {
  const [rows] = await connection.query(`SELECT 1 FROM ${mysql.escapeId(table)} LIMIT 1`);
  return rows.length > 0;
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

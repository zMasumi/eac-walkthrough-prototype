# Automated Enrollment Walkthrough and Orientation System (EAC Cavite)

A web-based enrollment walkthrough and campus orientation system for Emilio Aguinaldo College – Cavite.

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js + Express
- **Database:** MySQL

## Team Members (UCOS 4-2)
- **Jess Ermin Lugo:** Project Manager
- **Kevin Maglonzo:** Developer
- **Heinrich Santos:** System/Business Analyst
- **Darren Villanueva:** UI/UX Designer & QA/Tester
- **Whealheart Lee Aguan:** Technical Writer / Documentation Specialist

## Running the Project Locally
You need [Node.js](https://nodejs.org/) 18 or newer and MySQL (the MySQL in XAMPP works).

1. Install the packages (once, and again whenever `package.json` changes):
   ```
   npm install
   ```
2. Set up the database in phpMyAdmin (or the MySQL command line):
   - Create a database named `eac_enrollment`.
   - Import `database/users.sql`.
   - Import `database/seed_demo_user.sql` to add a demo account.
3. Copy `.env.example` to a new file named `.env` and enter your MySQL username and password.
   If you use XAMPP's default login (user `root`, no password), you can skip this step.
4. Start the server:
   ```
   npm start
   ```
5. Open http://localhost:3000 and log in with the demo account: **demo@example.com** / **Demo@1234**

Run the automated tests with `npm test` (no database needed).

## Project Structure
```
server/          Node.js + Express backend
  index.js       starts the server
  app.js         sessions, routes, and serves the pages in src/
  db.js          MySQL connection (settings come from .env)
  routes/        API endpoints (auth.js: login, logout, current user)
  models/        database queries (users.js)
  middleware/    requireLogin: protects pages and API routes
src/             frontend pages (HTML, CSS, JavaScript)
database/        SQL files for the tables and demo data
tests/           automated tests
docs/            requirements, design and testing documents
```
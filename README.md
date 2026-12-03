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

## What It Does
- **Students** register (Fig 5) as a new student, transferee or returnee. **My Walkthrough** (Fig 7) shows the enrollment steps for their student type: where to go, office hours, and a checklist of requirements. They check off each requirement, mark the step done, and see their progress. The next time they log in, they continue where they left off.
- **Everyone**, even without an account, can read the **Orientation Guide & FAQs** (Fig 8): offices, campus policies and a searchable list of questions.
- **Staff** use **Manage Content** (Fig 9) to add, edit, reorder and delete the enrollment steps and their checklists, and the orientation items. Students see the changes the next time they open the page.
- **Admins** can do everything staff can. They also manage **User Accounts** (add staff and admin accounts, change roles, disable accounts) and see the **Usage Reports** (how many students use the system, how far they are, and recent activity).
- **Dark mode** on every page. It follows the computer's light or dark setting, and the **Dark mode** button in the top bar switches it. The browser remembers the choice.

## Running the Project Locally
You need [Node.js](https://nodejs.org/) 18 or newer and MySQL (the MySQL in XAMPP works).

1. Install the packages (once, and again whenever `package.json` changes):
   ```
   npm install
   ```
2. If your MySQL login isn't XAMPP's default (user `root`, no password), copy `.env.example` to a new file named `.env` and enter your MySQL username and password.
3. Start MySQL (in XAMPP, click **Start** next to MySQL), then create the database, its tables, the demo accounts and the starting content (enrollment steps and orientation guide):
   ```
   npm run db:setup
   ```
   You can run it again any time, for example after someone adds a table: it only adds what's missing, and it never undoes changes that staff made.
4. Start the server:
   ```
   npm start
   ```
   While you work on the code, `npm run dev` restarts the server by itself whenever you save a file.
5. Open http://localhost:3000. Register a new student account, or log in with one of the demo accounts:

   | Role | Email | Password |
   |---|---|---|
   | Student (New Student) | demo@example.com | Demo@1234 |
   | Staff | staff@example.com | Staff@1234 |
   | Admin | admin@example.com | Admin@1234 |

   The demo accounts are for trying the system on your own computer only.

Run the automated tests with `npm test`. They use made-up data, so they need no database and never change it.

## Project Structure
```
server/            Node.js + Express backend
  index.js         starts the server
  app.js           sessions, the API routes, and which roles may open which pages
  db.js            MySQL connection (settings come from .env)
  validate.js      checks what the forms send
  usageReport.js   the math behind the admin's Usage Reports
  routes/          API endpoints: auth (register, log in), walkthrough, orientation, staff, admin
  models/          database queries, one file per table or feature
  middleware/      requireLogin.js: protects pages and API routes by role
src/               the pages; js/ has one script per page, plus common.js shared by all of them
database/          SQL files for the tables and demo data; setup.js runs them (npm run db:setup)
tests/             automated tests (npm test)
docs/              requirements, design and testing documents
```

| Page | Who can open it |
|---|---|
| `login.html`, `register.html` (Fig 5) | everyone |
| `orientation.html`: Orientation Guide & FAQs (Fig 8) | everyone |
| `dashboard.html`: Dashboard | every logged-in user |
| `walkthrough.html`: My Walkthrough (Fig 7) | students |
| `staff.html`: Manage Content (Fig 9) | staff and admins |
| `users.html`: User Accounts | admins |
| `reports.html`: Usage Reports | admins |

**Adding a table:** put its `CREATE TABLE IF NOT EXISTS ...` in a new `.sql` file in `database/`, and add the file name to `TABLE_FILES` at the top of `database/setup.js`. Starting data for it goes in another `.sql` file, listed in `DATA_FILES`.

## Credits
- Registration form (Fig 5): Heinrich Santos
- Enrollment steps and requirements for the walkthrough (Fig 7): Whealheart Lee Aguan (`docs/requirements/student_enrollment_walkthrough_progress_tracker_simple.md`)
- Orientation Guide & FAQs page and its table (Fig 8): Jess Ermin Lugo
- Staff content management requirements (Fig 9): Darren Villanueva (`docs/requirements/staff_content_management_tasks_requirements_orientation.md`)
- Server, database, login and roles: Kevin Maglonzo

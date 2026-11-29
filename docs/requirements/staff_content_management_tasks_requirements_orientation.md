# EAC Cavite Enrollment System — Milestone 3 UI/UX
## Staff Content Management: Steps, Requirements & Orientation

**User Story:**  
As staff, I want to add, edit, and delete enrollment steps, requirements, and orientation info so students see updated details.

---

## 1. Development Tasks & Checklist

### Task 1: Database Schema & Backend API (MySQL)
- [ ] Create/update MySQL tables for `enrollment_steps`, `enrollment_requirements`, and `orientation_modules`.
- [ ] Build RESTful CRUD (Create, Read, Update, Delete) endpoints so staff changes save directly to the database.

### Task 2: Role-Based Access Control (RBAC)
- [ ] Implement session/token middleware to verify user roles (`Staff`, `Admin`, `Student`).
- [ ] Restrict access to **Fig 9: Staff Steps** so only authorized staff/admin roles can view or modify content.

### Task 3: Staff Content Management UI (`Fig 9: Staff Steps`)
- [ ] Build forms and modals for staff to add, edit, and delete enrollment steps, requirement checklists, and orientation info.
- [ ] Add confirmation prompts before deleting active steps or requirements.

### Task 4: Student-Facing Dynamic Sync (`Fig 7` & `Fig 8`)
- [ ] Connect **Fig 7: Walkthrough** and **Fig 8: Orientation** to fetch live data from MySQL so staff updates reflect immediately for students.
- [ ] Filter displayed requirements dynamically based on the student's selected **Student Type** during registration (`Fig 5`).

---

## 2. Enrollment Requirements (By Student Type)

### New Student (Freshman)
- Original Form 138 (Grade 12 Report Card)
- Original Form 137 (Permanent Record)
- Certificate of Good Moral Character
- PSA Birth Certificate (Original and 2 photocopies)
- 2x2 ID Pictures (White background, formal attire)
- Accomplished EAC Cavite Student Health / Medical Form

### Transferee
- Honorable Dismissal / Transfer Credentials
- Official Transcript of Records (TOR) or Certified True Copy of Grades
- Certificate of Good Moral Character from previous school
- PSA Birth Certificate (2 photocopies)
- Course Description (for subject crediting evaluation)

### Old / Continuing Student
- Previous Semester Clearance Form
- Previous Semester Grade Slip / Portal Evaluation
- Validated EAC Cavite Student ID

---

## 3. Automated Orientation Content (`Fig 8: Orientation`)

### Module 1: Welcome to Emilio Aguinaldo College – Cavite
- **Overview:** Introduction to the institution's core values (*Virtue, Excellence, Service*) and academic calendar.
- **Key Offices Directory:** Registrar’s Office, Admissions Office, Treasury/Accounting, Office of Student Affairs (OSA), and IT Support.

### Module 2: Navigating the Automated Enrollment Walkthrough (`Fig 7`)
- **Step 1 – Profile & Document Upload:** Ensuring all required documents match your registered Student Type.
- **Step 2 – Advising & Subject Enlistment:** Reviewing curriculum checklists and locking in class schedules.
- **Step 3 – Assessment & Payment:** Viewing tuition breakdown and uploading proof of payment (or paying on-site at the Treasury).
- **Step 4 – Official Registration:** Downloading the official Certificate of Registration (COR) and claiming your validated ID.

### Module 3: Campus Policies & Student Portal Access
- **Account Activation:** Logging into the official EAC Cavite Student Portal and institutional email using your registered credentials.
- **Dress Code & ID Policy:** Guidelines on wearing the prescribed school uniform and displaying your student ID on campus.
- **Academic Integrity & Attendance:** Overview of grading systems, attendance thresholds, and student support services.
# EAC Cavite Enrollment System — Milestone 3 UI/UX
## Step-by-Step Enrollment Walkthrough & Progress Tracker

**User Story:**  
As a student or parent/guardian, I want to follow my enrollment steps, check off requirements, and see my progress so I know what to do next.

---

## 1. Development Tasks & Checklist

### Task 1: Student-Type Step Matching (`Fig 7: Walkthrough`)
**Acceptance Criteria:** Steps match the user's student type with instructions, office, location, and hours.
- [ ] Create/update MySQL tables for `enrollment_steps`, `enrollment_requirements`, and `office_directory` (office name, location, and office hours).
- [ ] Build a RESTful `GET` endpoint that returns the ordered steps for a given **Student Type** (`New Student`, `Transferee`, `Old/Continuing`).
- [ ] Display each step in **Fig 7: Walkthrough** with its **instructions**, **responsible office**, **location**, and **office hours**.
- [ ] Read the Student Type from the user's registration (`Fig 5`) so the correct step set loads automatically.

### Task 2: Requirement Check-Off & Step Completion
**Acceptance Criteria:** User can check off requirements and mark steps as completed.
- [ ] Add a checkbox next to every requirement in the active step's requirements checklist.
- [ ] Add a **"Mark Step as Completed"** button that is enabled once all required items in that step are checked (or immediately for steps with no checklist).
- [ ] Build `POST`/`PUT` endpoints to save checked requirements and completed steps per user in MySQL (`student_progress`, `student_requirement_checks`).
- [ ] Allow users to uncheck an item or undo a completed step, and update saved data accordingly.

### Task 3: Progress Indicator
**Acceptance Criteria:** Progress indicator updates completed, current, and remaining steps.
- [ ] Build a progress bar/stepper component that shows each step as **Completed**, **Current**, or **Remaining**.
- [ ] Display an overall completion percentage (see **Section 4: Progress Tracker Logic**).
- [ ] Update the indicator in real time whenever a requirement is checked or a step is marked as completed.
- [ ] Add a clear **"Next Step"** prompt so the user always knows what to do next.

### Task 4: Back Navigation & Resume Progress
**Acceptance Criteria:** User can go back to previous steps and resume progress.
- [ ] Add **Back** and **Next** buttons, and make completed steps in the stepper clickable.
- [ ] Keep checked items and completed steps intact when the user returns to a previous step.
- [ ] Save progress automatically so a returning user (or parent/guardian on the same account) resumes at their last active step after logging out or closing the browser.
- [ ] Load saved progress from MySQL on login and place the user on their **current step**.

---

## 2. Enrollment Steps (By Student Type)

> **Note:** Step content below is managed by staff through **Fig 9: Staff Steps**, so students always see the latest details.

### New Student (Freshman)
| Step | Title | Instructions | Office |
|------|-------|--------------|--------|
| 1 | Profile & Document Submission | Complete your profile, then upload or submit all required documents for verification. | Admissions Office |
| 2 | Advising & Subject Enlistment | Review your curriculum checklist and enlist your subjects and class schedule. | Registrar’s Office / Department Advising |
| 3 | Assessment & Payment | Review your tuition breakdown, then upload proof of payment or pay on-site. | Treasury/Accounting |
| 4 | Official Registration | Download your Certificate of Registration (COR) and claim your validated ID. | Registrar’s Office |

### Transferee
| Step | Title | Instructions | Office |
|------|-------|--------------|--------|
| 1 | Profile & Document Submission | Complete your profile, then submit your transfer credentials and other required documents. | Admissions Office |
| 2 | Credit Evaluation & Advising | Submit your course descriptions for subject crediting, then enlist your subjects once evaluated. | Department Head / Registrar’s Office |
| 3 | Assessment & Payment | Review your tuition breakdown, then upload proof of payment or pay on-site. | Treasury/Accounting |
| 4 | Official Registration | Download your Certificate of Registration (COR) and claim your validated ID. | Registrar’s Office |

### Old / Continuing Student
| Step | Title | Instructions | Office |
|------|-------|--------------|--------|
| 1 | Clearance & Profile Update | Update your profile and submit your previous semester clearance and grade slip. | Registrar’s Office |
| 2 | Advising & Subject Enlistment | Review your curriculum checklist and enlist your subjects and class schedule. | Department Advising |
| 3 | Assessment & Payment | Review your tuition breakdown, then upload proof of payment or pay on-site. | Treasury/Accounting |
| 4 | Official Registration | Download your Certificate of Registration (COR) and get your ID validated. | Registrar’s Office |

### Office Directory (Shown on Each Step)
| Office | Location | Hours |
|--------|----------|-------|
| Admissions Office | `[Building / Room — to be confirmed]` | `[Days & time — to be confirmed]` |
| Registrar’s Office | `[Building / Room — to be confirmed]` | `[Days & time — to be confirmed]` |
| Department Advising | `[Building / Room — to be confirmed]` | `[Days & time — to be confirmed]` |
| Treasury/Accounting | `[Building / Room — to be confirmed]` | `[Days & time — to be confirmed]` |

> Location and hours values are placeholders. Replace them with the official details from each office and manage them through **Fig 9: Staff Steps**.

---

## 3. Requirements Checklist (Check-Off Items by Student Type)

### New Student (Freshman)
- [ ] Original Form 138 (Grade 12 Report Card)
- [ ] Original Form 137 (Permanent Record)
- [ ] Certificate of Good Moral Character
- [ ] PSA Birth Certificate (Original and 2 photocopies)
- [ ] 2x2 ID Pictures (White background, formal attire)
- [ ] Accomplished EAC Cavite Student Health / Medical Form

### Transferee
- [ ] Honorable Dismissal / Transfer Credentials
- [ ] Official Transcript of Records (TOR) or Certified True Copy of Grades
- [ ] Certificate of Good Moral Character from previous school
- [ ] PSA Birth Certificate (2 photocopies)
- [ ] Course Description (for subject crediting evaluation)

### Old / Continuing Student
- [ ] Previous Semester Clearance Form
- [ ] Previous Semester Grade Slip / Portal Evaluation
- [ ] Validated EAC Cavite Student ID

---

## 4. Progress Tracker Logic

### Step States
| State | Indicator | Meaning |
|-------|-----------|---------|
| **Completed** | ✔ Filled / checked | All required items are checked and the step is marked as completed. |
| **Current** | ● Highlighted | The step the user is working on right now. |
| **Remaining** | ○ Empty / greyed out | Steps not yet started. |

### Calculation
```
Progress (%) = (Completed Steps ÷ Total Steps) × 100
```
**Example:** A New Student who has completed Step 1 and is now on Step 2 sees **25% complete — 1 completed, 1 current, 2 remaining.**

### Rules
- The overall percentage updates immediately after any check-off or step completion.
- Total steps depend on the user's **Student Type** (see Section 2).
- Progress is stored per user in MySQL, so it stays the same across devices and sessions.

---

## 5. Back Navigation & Resume Behavior

- **Going back:** Users can return to any completed step to review instructions or update checked requirements without losing progress on later steps.
- **Resuming:** On login, the system opens the user's **current step** automatically, with all previously checked items still marked.
- **Undoing a step:** If a completed step is changed back to incomplete, the progress indicator recalculates and the user is directed to that step as their new **current step**.
- **Parent/Guardian access:** A parent/guardian signed in to the student's account sees the same saved progress and can continue from where the student left off.

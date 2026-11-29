# EAC Cavite Enrollment System — Milestone 3 UI/UX
## Step-by-Step Enrollment Walkthrough & Progress Tracker

**User Story:**  
As a student or parent/guardian, I want to follow my enrollment steps, check off requirements, and see my progress so I know what to do next.

---

## 1. Development Tasks & Checklist

### Task 1: Steps by Student Type (`Fig 7: Walkthrough`)
- [ ] Show the enrollment steps that match the user's **Student Type** (selected in `Fig 5`).
- [ ] Each step displays its instructions, office, location, and hours.

### Task 2: Check Off Requirements & Complete Steps
- [ ] User can check off each requirement in a step.
- [ ] User can mark a step as completed.
- [ ] Save checked items and completed steps to the database.

### Task 3: Progress Indicator
- [ ] Show which steps are **completed**, **current**, and **remaining**.
- [ ] Update the indicator whenever the user checks an item or completes a step.

### Task 4: Go Back & Resume Progress
- [ ] User can go back to previous steps without losing progress.
- [ ] When the user logs in again, they continue from their last step.

---

## 2. Enrollment Steps (By Student Type)

### New Student (Freshman)
1. Profile & Document Submission
2. Advising & Subject Enlistment
3. Assessment & Payment
4. Official Registration

### Transferee
1. Profile & Document Submission
2. Credit Evaluation & Advising
3. Assessment & Payment
4. Official Registration

### Old / Continuing Student
1. Clearance & Profile Update
2. Advising & Subject Enlistment
3. Assessment & Payment
4. Official Registration

> Each step shows the office, location, and hours. Staff can update these details in `Fig 9: Staff Steps`.

---

## 3. Requirements (By Student Type)

### New Student (Freshman)
- Form 138 (Report Card)
- Form 137 (Permanent Record)
- Certificate of Good Moral Character
- PSA Birth Certificate
- 2x2 ID Pictures
- Student Health / Medical Form

### Transferee
- Honorable Dismissal / Transfer Credentials
- Transcript of Records (TOR)
- Certificate of Good Moral Character
- PSA Birth Certificate
- Course Description

### Old / Continuing Student
- Previous Semester Clearance Form
- Previous Semester Grade Slip
- Validated Student ID

---

## 4. Progress Tracker

| State | Meaning |
|-------|---------|
| **Completed** | The step is done. |
| **Current** | The step the user is working on now. |
| **Remaining** | Steps not yet started. |

**Progress (%)** = Completed Steps ÷ Total Steps × 100

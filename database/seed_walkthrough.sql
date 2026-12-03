-- Starter enrollment steps and requirements for each student type.
-- Steps and document lists: docs/requirements/student_enrollment_walkthrough_progress_tracker_simple.md
-- (Leo Aguan) and staff_content_management_tasks_requirements_orientation.md (Darren Villanueva).
-- Offices, rooms and hours are PLACEHOLDERS (the same ones as the Orientation
-- page). Verify them with EAC-Cavite. Staff can change everything on the Manage Content page.
-- npm run db:setup only runs this file while enrollment_steps is empty. It
-- adds everything or nothing (one transaction).

START TRANSACTION;

-- ---------- New Student (Freshman) ----------
INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('new', 1, 'Profile & Document Submission',
 'Check that your profile details are correct, then submit the documents below to the Admissions Office. Make sure they match your registered student type.',
 'Admissions Office', 'Main Building, Lobby Area (verify room)', 'Mon–Sat, 8:00 AM – 4:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Form 138 (Report Card)', 'Original Grade 12 report card', 1),
(@step, 'Form 137 (Permanent Record)', 'Original', 2),
(@step, 'Certificate of Good Moral Character', '', 3),
(@step, 'PSA Birth Certificate', 'Original and 2 photocopies', 4),
(@step, '2x2 ID Pictures', 'White background, formal attire', 5),
(@step, 'Student Health / Medical Form', 'Accomplished EAC Cavite Student Health / Medical Form', 6);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('new', 2, 'Advising & Subject Enlistment',
 'Meet your department adviser to review your curriculum checklist, then enlist your subjects and lock in your class schedule.',
 'Department / Advising', 'Engineering & Technology Building (verify room)', 'Mon–Fri, 9:00 AM – 4:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Meet your department adviser', '', 1),
(@step, 'Review your curriculum checklist', '', 2),
(@step, 'Enlist your subjects and confirm your class schedule', '', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('new', 3, 'Assessment & Payment',
 'Get your assessment to see your tuition breakdown. Pay at the Cashier (Treasury), or upload your proof of payment. Keep your official receipt.',
 'Cashier & Finance (Treasury)', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 4:30 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Get your assessment (tuition breakdown)', '', 1),
(@step, 'Pay your tuition or upload your proof of payment', 'Full payment and installment plans are offered', 2),
(@step, 'Keep your official receipt', 'The Registrar will ask for it', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('new', 4, 'Official Registration',
 'Bring your official receipt to the Registrar to finish your enrollment. Get your Certificate of Registration (COR) and claim your validated student ID.',
 'Registrar''s Office', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Submit your official receipt to the Registrar', '', 1),
(@step, 'Get your Certificate of Registration (COR)', '', 2),
(@step, 'Claim your validated student ID', '', 3);

-- ---------- Transferee ----------
INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('transferee', 1, 'Profile & Document Submission',
 'Check that your profile details are correct, then submit your transfer documents below to the Admissions Office. Make sure they match your registered student type.',
 'Admissions Office', 'Main Building, Lobby Area (verify room)', 'Mon–Sat, 8:00 AM – 4:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Honorable Dismissal / Transfer Credentials', '', 1),
(@step, 'Transcript of Records (TOR)', 'Official TOR or Certified True Copy of Grades', 2),
(@step, 'Certificate of Good Moral Character', 'From your previous school', 3),
(@step, 'PSA Birth Certificate', '2 photocopies', 4),
(@step, 'Course Description', 'For subject crediting evaluation', 5);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('transferee', 2, 'Credit Evaluation & Advising',
 'Your department adviser reviews your Transcript of Records and course descriptions to see which subjects can be credited. Then enlist the subjects you still need to take.',
 'Department / Advising', 'Engineering & Technology Building (verify room)', 'Mon–Fri, 9:00 AM – 4:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Have your TOR and course descriptions evaluated', '', 1),
(@step, 'Get your list of credited subjects', 'The Registrar records the result', 2),
(@step, 'Enlist your remaining subjects and confirm your class schedule', '', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('transferee', 3, 'Assessment & Payment',
 'Get your assessment to see your tuition breakdown. Pay at the Cashier (Treasury), or upload your proof of payment. Keep your official receipt.',
 'Cashier & Finance (Treasury)', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 4:30 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Get your assessment (tuition breakdown)', '', 1),
(@step, 'Pay your tuition or upload your proof of payment', 'Full payment and installment plans are offered', 2),
(@step, 'Keep your official receipt', 'The Registrar will ask for it', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('transferee', 4, 'Official Registration',
 'Bring your official receipt to the Registrar to finish your enrollment. Get your Certificate of Registration (COR) and claim your validated student ID.',
 'Registrar''s Office', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Submit your official receipt to the Registrar', '', 1),
(@step, 'Get your Certificate of Registration (COR)', '', 2),
(@step, 'Claim your validated student ID', '', 3);

-- ---------- Returnee (Old / Continuing Student) ----------
INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('returnee', 1, 'Clearance & Profile Update',
 'Settle any balance or hold from last semester, update your student profile, and submit the documents below to the Registrar.',
 'Registrar''s Office', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Previous Semester Clearance Form', '', 1),
(@step, 'Previous Semester Grade Slip', 'Or your portal evaluation', 2),
(@step, 'Validated Student ID', 'Your validated EAC Cavite student ID', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('returnee', 2, 'Advising & Subject Enlistment',
 'Meet your department adviser to review your curriculum checklist, then enlist your subjects and lock in your class schedule.',
 'Department / Advising', 'Engineering & Technology Building (verify room)', 'Mon–Fri, 9:00 AM – 4:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Meet your department adviser', '', 1),
(@step, 'Review your curriculum checklist', '', 2),
(@step, 'Enlist your subjects and confirm your class schedule', '', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('returnee', 3, 'Assessment & Payment',
 'Get your assessment to see your tuition breakdown. Pay at the Cashier (Treasury), or upload your proof of payment. Keep your official receipt.',
 'Cashier & Finance (Treasury)', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 4:30 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Get your assessment (tuition breakdown)', '', 1),
(@step, 'Pay your tuition or upload your proof of payment', 'Full payment and installment plans are offered', 2),
(@step, 'Keep your official receipt', 'The Registrar will ask for it', 3);

INSERT INTO enrollment_steps (enrollee_type, step_order, title, instructions, office, location, hours) VALUES
('returnee', 4, 'Official Registration',
 'Bring your official receipt to the Registrar to finish your enrollment. Get your Certificate of Registration (COR) and claim your validated student ID.',
 'Registrar''s Office', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM');
SET @step = LAST_INSERT_ID();
INSERT INTO enrollment_requirements (step_id, label, details, sort_order) VALUES
(@step, 'Submit your official receipt to the Registrar', '', 1),
(@step, 'Get your Certificate of Registration (COR)', '', 2),
(@step, 'Claim your validated student ID', '', 3);

COMMIT;

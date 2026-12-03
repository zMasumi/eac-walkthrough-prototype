-- Starter content for the Orientation Guide & FAQs (Fig 8).
-- Items 1-14: Jess Lugo (from the first version of orientation_faqs.sql).
-- The rest: from the orientation modules in
-- docs/requirements/staff_content_management_tasks_requirements_orientation.md (Darren Villanueva).
-- Office rooms, hours and policy wording are PLACEHOLDERS. Verify with EAC-Cavite.
-- npm run db:setup only runs this file while orientation_items is empty. It
-- adds everything or nothing (one transaction).

START TRANSACTION;

INSERT INTO orientation_items (category, title, body, location, hours, audience, keywords, sort_order) VALUES
('office', 'Registrar''s Office', 'Official enrollment, records, TOR, certificates and subject credits.', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM', 'new,transferee,returning', 'registrar records enrollment tor certificate credit', 1),
('office', 'Cashier & Finance', 'Tuition and fee payments, official receipts and balance inquiries.', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 4:30 PM', 'new,transferee,returning,parents', 'cashier finance treasury accounting payment tuition fee balance receipt', 2),
('office', 'Department / Advising', 'Subject advising, assessment and schedule concerns for your program.', 'Engineering & Technology Building (verify room)', 'Mon–Fri, 9:00 AM – 4:00 PM', 'new,transferee,returning', 'department advising adviser dean subjects schedule assessment', 3),
('office', 'Admissions Office', 'Admission requirements, applications and new-student onboarding.', 'Main Building, Lobby Area (verify room)', 'Mon–Sat, 8:00 AM – 4:00 PM', 'new,transferee,parents', 'admissions apply application requirements new student', 4),
('office', 'School Clinic', 'Basic first aid and health forms required during enrollment.', 'Campus Clinic (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM', 'new,transferee,returning', 'clinic nurse medical health first aid', 5),

('policy', 'Payment options and deadlines', 'Full payment and installment plans are offered. Pay by the posted deadline to keep your slot. Always keep your official receipt.', '', '', 'new,transferee,returning,parents', 'payment installment deadline tuition', 1),
('policy', 'Late enrollment', 'Enrolling after the posted period may need approval and may include a late fee. Ask the Registrar for the current schedule.', '', '', 'returning,transferee', 'late enrollment fee deadline', 2),
('policy', 'Adding, dropping and changing subjects', 'Changes must be approved by your adviser and filed with the Registrar within the posted period.', '', '', 'new,transferee,returning', 'add drop change subject shifting', 3),
('policy', 'School ID and uniform', 'Wear your school ID inside campus. Follow the uniform and dress code for your program.', '', '', 'new,returning,parents', 'id uniform dress code', 4),

('faq', 'What documents do I need as a new student?', 'Usually your admission slip, report card or Form 138, PSA birth certificate, good moral certificate and ID photos. Admissions will confirm the final list.', '', '', 'new,parents', 'documents requirements form 138 psa birth certificate', 1),
('faq', 'I am a transferee. How do my subjects get credited?', 'Submit your Transcript of Records, then your department adviser reviews which subjects can be credited. The Registrar records the result.', '', '', 'transferee', 'transferee credit tor transfer subjects', 2),
('faq', 'Where do I go first on enrollment day?', 'Start with your department adviser for assessment, then the Cashier to pay, then the Registrar to finish your enrollment.', '', '', 'new,transferee,returning', 'first steps enrollment day order process', 3),
('faq', 'Can my parent or guardian pay for me?', 'Yes. The person paying should bring a valid ID and the student''s name and student number.', '', '', 'parents', 'parent guardian pay payment representative', 4),
('faq', 'I have an unpaid balance. Can I still enroll?', 'Balances usually need to be cleared or settled with the Cashier first. Ask Cashier & Finance about your options.', '', '', 'returning', 'balance unpaid hold clearance', 5);

INSERT INTO orientation_items (category, title, body, location, hours, audience, keywords, sort_order) VALUES
('office', 'Office of Student Affairs (OSA)', 'Student organizations, activities and student support services.', 'Main Building (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM', 'new,transferee,returning,parents', 'osa student affairs organizations activities support', 6),
('office', 'IT Support', 'Help with your student portal and school email: account activation, password resets and login problems.', 'Main Building (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM', 'new,transferee,returning', 'it support portal email password account login', 7),

('policy', 'Student portal and school email', 'After enrollment, activate your EAC Cavite student portal and school email using your registered details. Ask IT Support if you can''t log in.', '', '', 'new,transferee,returning', 'portal email account activation login password', 5),
('policy', 'Academic integrity and attendance', 'Do your own work and credit your sources. Attend your classes: missing too many meetings can affect your grade. Ask your adviser about the grading system and the attendance limit.', '', '', 'new,transferee,returning,parents', 'academic integrity honesty cheating plagiarism attendance absences grading', 6),

('faq', 'What are EAC Cavite''s core values?', 'Virtue, Excellence and Service. They guide the school''s programs and student activities.', '', '', 'new,transferee,returning,parents', 'core values virtue excellence service about school', 6),
('faq', 'How does the online enrollment walkthrough work?', 'Log in and open My Walkthrough. It lists the enrollment steps for your student type, with the office, location and hours of each one. Check off each requirement as you finish it, then mark the step as done. The progress bar shows how far you are, and you continue where you left off when you log in again.', '', '', 'new,transferee,returning,parents', 'walkthrough steps progress online enrollment how checklist', 7);

COMMIT;

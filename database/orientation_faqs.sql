-- database/orientation_faqs.sql
-- Run with:  mysql -u <user> -p <database_name> < database/orientation_faqs.sql
-- Office rooms, hours and policy wording are PLACEHOLDERS. Verify with EAC-Cavite.

DROP TABLE IF EXISTS orientation_items;

CREATE TABLE orientation_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category    ENUM('office', 'policy', 'faq') NOT NULL,
  title       VARCHAR(160) NOT NULL,
  body        TEXT NOT NULL,
  location    VARCHAR(160) NOT NULL DEFAULT '',
  hours       VARCHAR(120) NOT NULL DEFAULT '',
  audience    SET('new', 'transferee', 'returning', 'parents') NOT NULL DEFAULT '',
  keywords    VARCHAR(255) NOT NULL DEFAULT '',
  sort_order  INT NOT NULL DEFAULT 0,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category, sort_order),
  FULLTEXT KEY ft_search (title, body, keywords)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO orientation_items (category, title, body, location, hours, audience, keywords, sort_order) VALUES
('office', 'Registrar''s Office', 'Official enrollment, records, TOR, certificates and subject credits.', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 5:00 PM', 'new,transferee,returning', 'registrar records enrollment tor certificate credit', 1),
('office', 'Cashier & Finance', 'Tuition and fee payments, official receipts and balance inquiries.', 'Main Building, Ground Floor (verify room)', 'Mon–Fri, 8:00 AM – 4:30 PM', 'new,transferee,returning,parents', 'cashier finance payment tuition fee balance receipt', 2),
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

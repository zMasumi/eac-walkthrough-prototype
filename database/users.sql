-- Accounts for students, staff and admins.
--   role           student: made by the registration form (Fig 5)
--                  staff:   manages enrollment steps, requirements and orientation info (Fig 9)
--                  admin:   also manages accounts and sees the usage reports
--   enrollee_type  the student type chosen when registering; empty for staff and admins
--   is_active      0 = disabled by an admin: the account can't log in
-- Databases made before roles existed get the new columns from database/setup.js.

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  enrollee_type ENUM('new','transferee','returnee') NULL,
  role ENUM('student','staff','admin') NOT NULL DEFAULT 'student',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL DEFAULT NULL
);

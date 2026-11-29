-- Demo account for trying out the login page.
-- For local development only: do not import this into a real (production) database.
--   Email:    demo@example.com
--   Password: Demo@1234
-- Import database/users.sql first, then this file.

INSERT INTO users (full_name, email, password_hash, enrollee_type)
VALUES ('Demo Student', 'demo@example.com', '$2b$10$t.8OdhkQdc15JOzHTnYQiepOTd/65abxoWj6Odr2hLvf.Vm0POhp.', 'new');

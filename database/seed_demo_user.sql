-- Demo accounts for trying out the system, one for each role.
-- For local development only: do not import this into a real (production) database.
--   Student: demo@example.com   / Demo@1234   (New Student)
--   Staff:   staff@example.com  / Staff@1234
--   Admin:   admin@example.com  / Admin@1234
-- npm run db:setup runs this after creating the tables.
-- INSERT IGNORE skips an account that already exists.

INSERT IGNORE INTO users (full_name, email, password_hash, enrollee_type, role)
VALUES
  ('Demo Student', 'demo@example.com', '$2b$10$t.8OdhkQdc15JOzHTnYQiepOTd/65abxoWj6Odr2hLvf.Vm0POhp.', 'new', 'student'),
  ('Demo Staff', 'staff@example.com', '$2b$10$1K0vOGKFFy9mFz8K1ZbMC.udmPczfG6NuU1XHsx8bu6n.wS2p.ZnS', NULL, 'staff'),
  ('Demo Admin', 'admin@example.com', '$2b$10$fU.pO0mXSCGexAG67VP/i.NAVlVC.pRlEX9FIP7WprKCfcsriLPEW', NULL, 'admin');

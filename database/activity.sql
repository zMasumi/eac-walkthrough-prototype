-- What happens in the system, for the admin's usage reports.
--   action   login, register, step_completed, content_changed, account_changed
--   details  a short description, e.g. 'Step 2: Advising & Subject Enlistment'
-- If an account is deleted its activity stays, without a name (user_id becomes NULL).

CREATE TABLE IF NOT EXISTS activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  action VARCHAR(30) NOT NULL,
  details VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_activity_time (created_at),
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

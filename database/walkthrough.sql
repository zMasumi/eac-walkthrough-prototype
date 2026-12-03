-- Enrollment walkthrough and progress tracker (Fig 7), edited by staff on the
-- Manage Content page (Fig 9). Starter content: seed_walkthrough.sql.

-- The enrollment steps for each student type, in order.
CREATE TABLE IF NOT EXISTS enrollment_steps (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  enrollee_type ENUM('new','transferee','returnee') NOT NULL,
  step_order    INT NOT NULL,
  title         VARCHAR(120) NOT NULL,
  instructions  TEXT NOT NULL,
  office        VARCHAR(120) NOT NULL DEFAULT '',
  location      VARCHAR(160) NOT NULL DEFAULT '',
  hours         VARCHAR(120) NOT NULL DEFAULT '',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_steps_type (enrollee_type, step_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- The checklist of each step: documents to bring or things to do.
CREATE TABLE IF NOT EXISTS enrollment_requirements (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  step_id    INT NOT NULL,
  label      VARCHAR(160) NOT NULL,
  details    VARCHAR(255) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_requirement_step FOREIGN KEY (step_id) REFERENCES enrollment_steps(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Steps each student has marked as done.
CREATE TABLE IF NOT EXISTS student_step_progress (
  user_id      INT NOT NULL,
  step_id      INT NOT NULL,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, step_id),
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_step FOREIGN KEY (step_id) REFERENCES enrollment_steps(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Requirements each student has checked off.
CREATE TABLE IF NOT EXISTS student_requirement_checks (
  user_id        INT NOT NULL,
  requirement_id INT NOT NULL,
  checked_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, requirement_id),
  CONSTRAINT fk_check_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_check_requirement FOREIGN KEY (requirement_id) REFERENCES enrollment_requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- The step each student looked at last, so they continue there next time.
CREATE TABLE IF NOT EXISTS student_last_step (
  user_id    INT PRIMARY KEY,
  step_id    INT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_last_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_last_step FOREIGN KEY (step_id) REFERENCES enrollment_steps(id) ON DELETE CASCADE
) ENGINE=InnoDB;

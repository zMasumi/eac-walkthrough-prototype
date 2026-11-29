
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  enrollee_type ENUM('new','transferee','returnee') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

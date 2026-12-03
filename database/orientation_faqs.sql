-- Orientation Guide & FAQs (Fig 8): offices, policies and FAQs. Table design: Jess Lugo.
-- Staff edit the items on the Manage Content page. Starter content: seed_orientation.sql.
-- Office rooms, hours and policy wording are PLACEHOLDERS. Verify with EAC-Cavite.

CREATE TABLE IF NOT EXISTS orientation_items (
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

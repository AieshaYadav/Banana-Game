-- Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
-- Banana Quest database schema (MySQL 8+ / MariaDB 10.5+)
CREATE DATABASE IF NOT EXISTS banana_quest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE banana_quest;

CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(20)  NOT NULL UNIQUE,
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(100) NOT NULL,           -- bcrypt hash, never the password
  display_name    VARCHAR(30)  NOT NULL,
  avatar          VARCHAR(20)  NOT NULL DEFAULT 'banana',
  bio             VARCHAR(160) NOT NULL DEFAULT '',
  total_points    INT UNSIGNED NOT NULL DEFAULT 0,
  current_streak  INT UNSIGNED NOT NULL DEFAULT 0,
  best_streak     INT UNSIGNED NOT NULL DEFAULT 0,
  rounds_played   INT UNSIGNED NOT NULL DEFAULT 0,
  rounds_won      INT UNSIGNED NOT NULL DEFAULT 0,
  created_at      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_users_points (total_points DESC, rounds_won DESC)
) ENGINE=InnoDB;

-- One row per puzzle. The solution lives ONLY here, never sent to the browser
-- until the round has finished.
CREATE TABLE IF NOT EXISTS rounds (
  id             CHAR(36)      NOT NULL PRIMARY KEY,   -- random UUID, not guessable
  user_id        INT UNSIGNED  NOT NULL,
  solution       TINYINT UNSIGNED NOT NULL,
  decoy          TINYINT UNSIGNED NOT NULL,            -- used for hint 3
  image          MEDIUMTEXT    NOT NULL,               -- data URI of the puzzle image
  status         ENUM('active','won','lost','expired') NOT NULL DEFAULT 'active',
  attempts       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  hints_used     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  points_awarded INT UNSIGNED  NOT NULL DEFAULT 0,
  started_at     DATETIME(3)   NOT NULL,
  expires_at     DATETIME(3)   NOT NULL,
  finished_at    DATETIME(3)   NULL,
  CONSTRAINT fk_rounds_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_rounds_user_status (user_id, status),
  INDEX idx_rounds_week (status, finished_at, user_id)
) ENGINE=InnoDB;

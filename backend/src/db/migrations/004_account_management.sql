ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0
  CHECK (must_change_password IN (0, 1));

ALTER TABLE users ADD COLUMN temporary_password_expires_at TEXT;

ALTER TABLE users ADD COLUMN password_updated_at TEXT NOT NULL DEFAULT '';

UPDATE users
SET password_updated_at = COALESCE(updated_at, created_at);

ALTER TABLE users ADD COLUMN account_created_by INTEGER
  REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_users_account_created_by
  ON users(account_created_by);

CREATE INDEX IF NOT EXISTS idx_users_must_change_password
  ON users(must_change_password);

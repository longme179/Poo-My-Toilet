-- Google OAuth accounts & sessions + 1 active toilet per signed-in account
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_sub TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at INTEGER NOT NULL,
  last_login_at INTEGER NOT NULL,
  UNIQUE(provider, provider_sub)
);

CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions(expires_at);

ALTER TABLE toilets ADD COLUMN owner_user_id TEXT;

-- Replace strict 1-per-IP / 1-per-device creation locks with 1 active toilet per signed-in user account
DROP INDEX IF EXISTS uniq_toilets_creator_ip;
DROP INDEX IF EXISTS uniq_toilets_device_hash;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_toilets_owner_user
  ON toilets(owner_user_id) WHERE owner_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_toilets_creator_ip
  ON toilets(creator_ip_hash) WHERE creator_ip_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_toilets_device_hash
  ON toilets(device_token_hash) WHERE device_token_hash IS NOT NULL;

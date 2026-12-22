-- Enforce 1 active toilet per IP hash and per device token hash atomically at the DB level
DROP INDEX IF EXISTS idx_toilets_creator_ip;
DROP INDEX IF EXISTS idx_toilets_device_hash;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_toilets_creator_ip
  ON toilets(creator_ip_hash) WHERE creator_ip_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_toilets_device_hash
  ON toilets(device_token_hash) WHERE device_token_hash IS NOT NULL;

-- Index owner_sessions.created_at for fast 30-day TTL sweeps
CREATE INDEX IF NOT EXISTS idx_owner_sessions_created
  ON owner_sessions(created_at);

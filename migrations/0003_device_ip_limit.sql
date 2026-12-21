-- Track creator IP hash (1 active toilet per IP) and HttpOnly device token hash (passwordless auto-login)
ALTER TABLE toilets ADD COLUMN creator_ip_hash TEXT;
ALTER TABLE toilets ADD COLUMN device_token_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_toilets_creator_ip ON toilets(creator_ip_hash);
CREATE INDEX IF NOT EXISTS idx_toilets_device_hash ON toilets(device_token_hash);

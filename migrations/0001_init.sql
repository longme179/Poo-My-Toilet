-- Initial schema for Poo My Toilet (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS toilets (
  slug TEXT PRIMARY KEY,
  owner_name TEXT NOT NULL,
  bowl_style TEXT NOT NULL,
  topper TEXT NOT NULL,
  backdrop TEXT NOT NULL,
  unlock_mode TEXT NOT NULL CHECK (unlock_mode IN ('instant', 'date', 'clog')),
  unlock_at INTEGER,
  unlock_count INTEGER,
  force_unlocked INTEGER NOT NULL DEFAULT 0,
  is_closed INTEGER NOT NULL DEFAULT 0,
  owner_token_hash TEXT NOT NULL,
  pin_hash TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS poos (
  id TEXT PRIMARY KEY,
  toilet_slug TEXT NOT NULL REFERENCES toilets(slug) ON DELETE CASCADE,
  poo_type TEXT NOT NULL,
  garnish TEXT NOT NULL DEFAULT 'none',
  sender_name TEXT NOT NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  is_secret INTEGER NOT NULL DEFAULT 1,
  message TEXT NOT NULL,
  slot_seed INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_poos_toilet_created
  ON poos(toilet_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window
  ON rate_limits(window_start);

CREATE TABLE IF NOT EXISTS owner_sessions (
  token_hash TEXT PRIMARY KEY,
  toilet_slug TEXT NOT NULL REFERENCES toilets(slug) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_owner_sessions_slug
  ON owner_sessions(toilet_slug);

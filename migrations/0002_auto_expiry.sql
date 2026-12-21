-- Track toilet activity for 30-day inactivity auto-expiry
ALTER TABLE toilets ADD COLUMN last_active_at INTEGER NOT NULL DEFAULT 0;

UPDATE toilets
SET last_active_at = MAX(
  created_at,
  COALESCE((SELECT MAX(created_at) FROM poos WHERE poos.toilet_slug = toilets.slug), created_at)
)
WHERE last_active_at = 0;

CREATE INDEX IF NOT EXISTS idx_toilets_last_active
  ON toilets(last_active_at);

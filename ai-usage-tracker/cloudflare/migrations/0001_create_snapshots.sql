CREATE TABLE IF NOT EXISTS usage_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  captured_at TEXT NOT NULL,
  source TEXT NOT NULL,
  payload_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_usage_snapshots_captured_at
  ON usage_snapshots(captured_at DESC);
CREATE TABLE IF NOT EXISTS tracker_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

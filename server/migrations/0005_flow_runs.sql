CREATE TABLE IF NOT EXISTS flow_runs (
  token TEXT PRIMARY KEY REFERENCES participants(token) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  points INTEGER,
  hits INTEGER
);

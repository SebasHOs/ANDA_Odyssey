CREATE TABLE IF NOT EXISTS final_runs (
  token TEXT PRIMARY KEY REFERENCES participants(token) ON DELETE CASCADE,
  slot TEXT NOT NULL, clock_minutes INTEGER NOT NULL, completed_at INTEGER
);


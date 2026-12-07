PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS participants (
  token TEXT PRIMARY KEY, edition TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS participant_expiry ON participants(expires);
CREATE TABLE IF NOT EXISTS attempts (
  token TEXT NOT NULL REFERENCES participants(token) ON DELETE CASCADE,
  event TEXT NOT NULL, question INTEGER NOT NULL, deadline INTEGER NOT NULL,
  choice INTEGER, points INTEGER, PRIMARY KEY(token, event, question)
);
CREATE TABLE IF NOT EXISTS subscriptions (
  endpoint TEXT PRIMARY KEY, token TEXT NOT NULL REFERENCES participants(token) ON DELETE CASCADE,
  details TEXT NOT NULL, since INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS deliveries (
  endpoint TEXT NOT NULL REFERENCES subscriptions(endpoint) ON DELETE CASCADE,
  opening INTEGER NOT NULL, retry_after INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(endpoint, opening)
);

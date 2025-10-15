-- D1 / SQLite schema for storing webhook access logs
-- Creates a simple table with server-side timestamp

CREATE TABLE IF NOT EXISTS access_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  provider TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT,
  -- Unix epoch seconds when received by the Worker
  ts INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_access_logs_ts ON access_logs (ts DESC);
CREATE INDEX IF NOT EXISTS idx_access_logs_email ON access_logs (email);


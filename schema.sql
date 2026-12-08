CREATE TABLE IF NOT EXISTS readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fridge_c REAL NOT NULL,
  ambient_c REAL,
  humidity_pct REAL,
  recorded_at TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'local-bridge'
);
CREATE INDEX IF NOT EXISTS idx_readings_recorded_at ON readings(recorded_at);

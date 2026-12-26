PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS profiles (
  player_id TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL CHECK(length(display_name) BETWEEN 1 AND 24),
  avatar_url TEXT,
  country_code TEXT NOT NULL DEFAULT 'IN' CHECK(length(country_code) = 2),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS lap_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL REFERENCES profiles(player_id) ON DELETE CASCADE,
  stage_id TEXT NOT NULL CHECK(length(stage_id) BETWEEN 1 AND 48),
  lap_time_ms INTEGER NOT NULL CHECK(lap_time_ms > 0 AND lap_time_ms < 3600000),
  vehicle_id TEXT NOT NULL DEFAULT 'default',
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  verified INTEGER NOT NULL DEFAULT 0 CHECK(verified IN (0,1))
);

CREATE TABLE IF NOT EXISTS race_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  race_id TEXT NOT NULL,
  player_id TEXT NOT NULL REFERENCES profiles(player_id) ON DELETE CASCADE,
  stage_id TEXT NOT NULL,
  position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 10),
  total_time_ms INTEGER NOT NULL CHECK(total_time_ms > 0),
  best_lap_ms INTEGER,
  completed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(race_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_lap_stage_time ON lap_records(stage_id, lap_time_ms ASC, recorded_at ASC);
CREATE INDEX IF NOT EXISTS idx_lap_player_date ON lap_records(player_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_history_player_date ON race_history(player_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_history_stage_position ON race_history(stage_id, position ASC, total_time_ms ASC);

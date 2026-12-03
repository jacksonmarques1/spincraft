CREATE TABLE IF NOT EXISTS rooms (
  pin TEXT PRIMARY KEY,
  host_session TEXT NOT NULL,
  mode TEXT NOT NULL,
  title TEXT NOT NULL,
  config TEXT NOT NULL,
  phase TEXT NOT NULL DEFAULT 'lobby',
  current_id TEXT,
  current_result TEXT,
  opened_at INTEGER,
  deadline INTEGER,
  revealed INTEGER NOT NULL DEFAULT 0,
  bonus_round INTEGER NOT NULL DEFAULT 0,
  used TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  ended_at INTEGER,
  expires_at INTEGER
);
CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  pin TEXT NOT NULL REFERENCES rooms(pin) ON DELETE CASCADE,
  session TEXT NOT NULL,
  nickname TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  UNIQUE(pin, session),
  UNIQUE(pin, nickname)
);
CREATE TABLE IF NOT EXISTS answers (
  id TEXT PRIMARY KEY,
  pin TEXT NOT NULL REFERENCES rooms(pin) ON DELETE CASCADE,
  participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  choice INTEGER NOT NULL,
  elapsed_ms INTEGER NOT NULL,
  correct INTEGER,
  base_points INTEGER NOT NULL DEFAULT 0,
  combo_points INTEGER NOT NULL DEFAULT 0,
  round_points INTEGER NOT NULL DEFAULT 0,
  submitted_at INTEGER NOT NULL,
  UNIQUE(pin, participant_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_answers_pin ON answers(pin);
CREATE INDEX IF NOT EXISTS idx_participants_pin ON participants(pin);

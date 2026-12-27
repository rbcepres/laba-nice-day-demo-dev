-- This Worker is environment-specific and permits exactly one cloud writer.
-- dataset_id survives replacement pairing; active_device_id is switched atomically.
CREATE TABLE IF NOT EXISTS backup_control (
  id TEXT PRIMARY KEY CHECK (id = 'primary'),
  dataset_id TEXT NOT NULL,
  active_device_id TEXT,
  active_device_ready INTEGER NOT NULL DEFAULT 1,
  retention_json TEXT NOT NULL DEFAULT '{"daily":7,"weekly":4,"monthly":3}',
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cloud_backup (
  file_id TEXT PRIMARY KEY,
  dataset_id TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS cloud_backup_dataset_created ON cloud_backup(dataset_id, created_at DESC);
CREATE TABLE IF NOT EXISTS upload_session (
  id TEXT PRIMARY KEY,
  dataset_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  size INTEGER NOT NULL,
  session_cipher TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  completed_at INTEGER,
  completed_file_id TEXT
);

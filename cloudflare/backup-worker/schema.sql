PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS oauth_state (
  state_hash TEXT PRIMARY KEY,
  verifier TEXT NOT NULL,
  nonce TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS oauth_connection (
  id TEXT PRIMARY KEY CHECK (id = 'primary'),
  owner_sub TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  refresh_cipher TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'connected'
);
CREATE TABLE IF NOT EXISTS device_pairing (
  code_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE TABLE IF NOT EXISTS device (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  public_jwk TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER,
  last_seen_at INTEGER
);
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
  drive_sha256 TEXT,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0,
  drive_revision_id TEXT,
  operation_claimed_at INTEGER,
  trashed_at INTEGER,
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
  completed_file_id TEXT,
  completion_claimed_at INTEGER,
  verified_file_id TEXT,
  verified_revision_id TEXT,
  verified_sha256 TEXT,
  client_digest TEXT,
  verified_at INTEGER
);
CREATE TABLE IF NOT EXISTS used_challenge (
  nonce TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS used_challenge_expiry ON used_challenge(expires_at);

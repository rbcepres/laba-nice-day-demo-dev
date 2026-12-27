-- Drive SHA-256 and binary revision identity are required for future verified rows.
-- Existing client-attested rows remain in Drive but are no longer represented as independently verified.
ALTER TABLE cloud_backup ADD COLUMN drive_revision_id TEXT;
ALTER TABLE cloud_backup ADD COLUMN drive_sha256 TEXT;
ALTER TABLE upload_session ADD COLUMN completion_claimed_at INTEGER;
ALTER TABLE upload_session ADD COLUMN verified_file_id TEXT;
ALTER TABLE upload_session ADD COLUMN verified_revision_id TEXT;
ALTER TABLE upload_session ADD COLUMN verified_sha256 TEXT;
ALTER TABLE upload_session ADD COLUMN client_digest TEXT;
ALTER TABLE upload_session ADD COLUMN verified_at INTEGER;
UPDATE cloud_backup SET verified=0 WHERE verified=1;

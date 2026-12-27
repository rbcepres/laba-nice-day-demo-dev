-- Retention moves verified, expired recovery points to Drive Trash.
-- Keep the database row so an owner can recover the exact file during Drive's
-- recovery window. Never empty Drive Trash from the Worker.
ALTER TABLE cloud_backup ADD COLUMN trashed_at INTEGER;

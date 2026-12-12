-- Manual rollback for 0005_difficulty_xp (not run by `prisma migrate deploy`; Prisma has no down migrations).
-- Contract step: only after the API version that reads these columns is no longer deployed.
-- Dropping loses XP history; take a backup first and remove the row from _prisma_migrations afterwards.
DROP TABLE IF EXISTS "level_progress";
DROP TABLE IF EXISTS "xp_config";
ALTER TABLE "audit_logs" DROP COLUMN IF EXISTS "detail";
ALTER TABLE "progress" DROP COLUMN IF EXISTS "highest_difficulty";
ALTER TABLE "attempts"
  DROP COLUMN IF EXISTS "first_pass",
  DROP COLUMN IF EXISTS "xp_awarded",
  DROP COLUMN IF EXISTS "passed",
  DROP COLUMN IF EXISTS "mode",
  DROP COLUMN IF EXISTS "difficulty";

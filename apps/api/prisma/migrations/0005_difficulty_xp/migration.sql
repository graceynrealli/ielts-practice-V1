-- FEAT-014: difficulty levels and XP. Expand-only: new nullable/defaulted columns and new tables,
-- so the previous API version keeps working on the migrated schema.
-- Rollback (manual, only if needed): see down.sql in this folder.

-- AlterTable
ALTER TABLE "attempts"
  ADD COLUMN IF NOT EXISTS "difficulty" TEXT,
  ADD COLUMN IF NOT EXISTS "mode" TEXT,
  ADD COLUMN IF NOT EXISTS "passed" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "xp_awarded" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "first_pass" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "progress" ADD COLUMN IF NOT EXISTS "highest_difficulty" TEXT;

ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "detail" JSONB;

-- CreateTable
CREATE TABLE IF NOT EXISTS "level_progress" (
    "user_id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "best_score" INTEGER,
    "xp_awarded" INTEGER NOT NULL DEFAULT 0,
    "passed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "level_progress_pkey" PRIMARY KEY ("user_id","lesson_id","difficulty"),
    CONSTRAINT "level_progress_difficulty_check" CHECK ("difficulty" IN ('easy', 'medium', 'hard')),
    CONSTRAINT "level_progress_status_check" CHECK ("status" IN ('attempted', 'passed'))
);

CREATE INDEX IF NOT EXISTS "level_progress_user_id_idx" ON "level_progress"("user_id");

DO $$ BEGIN
  ALTER TABLE "level_progress" ADD CONSTRAINT "level_progress_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "xp_config" (
    "id" INTEGER NOT NULL,
    "easy_xp" INTEGER NOT NULL,
    "medium_xp" INTEGER NOT NULL,
    "hard_xp" INTEGER NOT NULL,
    "row_version" INTEGER NOT NULL DEFAULT 0,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "xp_config_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "xp_config_single_row" CHECK ("id" = 1),
    CONSTRAINT "xp_config_easy_range" CHECK ("easy_xp" BETWEEN 0 AND 1000),
    CONSTRAINT "xp_config_medium_range" CHECK ("medium_xp" BETWEEN 0 AND 1000),
    CONSTRAINT "xp_config_hard_range" CHECK ("hard_xp" BETWEEN 0 AND 1000)
);

-- Backfill 1: default XP values. Never overwrites a row that already exists (AC32).
INSERT INTO "xp_config" ("id", "easy_xp", "medium_xp", "hard_xp", "row_version", "updated_by", "updated_at")
VALUES (1, 10, 20, 30, 0, NULL, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Backfill 2 (decision of grace on "old learners"): every lesson already completed counts as passed
-- on all three difficulties with xp 0, so nothing is retro-awarded and replays give no XP (D9).
-- highest_difficulty stays NULL (no badge).
INSERT INTO "level_progress" ("user_id", "lesson_id", "difficulty", "status", "best_score", "xp_awarded", "passed_at", "updated_at")
SELECT p."user_id", p."lesson_id", d."difficulty", 'passed', p."score", 0, p."updated_at", CURRENT_TIMESTAMP
FROM "progress" p
CROSS JOIN (VALUES ('easy'), ('medium'), ('hard')) AS d("difficulty")
WHERE p."status" = 'completed'
ON CONFLICT ("user_id", "lesson_id", "difficulty") DO NOTHING;

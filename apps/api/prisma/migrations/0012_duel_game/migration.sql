-- FEAT-029: several duel games. Expand-only; the default covers rows written by the previous API during a deploy.
-- Rollback (manual, only if needed): ALTER TABLE "duel_matches" DROP COLUMN "game";
-- Before rolling the API back, turn DUEL_MEMORY_ENABLED and DUEL_WORDSEARCH_ENABLED off and let their rooms expire.

ALTER TABLE "duel_matches" ADD COLUMN IF NOT EXISTS "game" TEXT NOT NULL DEFAULT 'ghepchu';

-- FEAT-029: several duel games. Expand-only; the default covers rows written by the previous API during a deploy.
-- Rollback: leave the column in place (docs/deploy.md); the previous API does not read it. Dropping it by hand would
-- leave _prisma_migrations saying this migration ran, so it would not be added back.
-- Before rolling the API back, turn DUEL_MEMORY_ENABLED and DUEL_WORDSEARCH_ENABLED off and let their rooms expire.

ALTER TABLE "duel_matches" ADD COLUMN IF NOT EXISTS "game" TEXT NOT NULL DEFAULT 'ghepchu';

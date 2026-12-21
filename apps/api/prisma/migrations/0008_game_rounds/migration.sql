-- FEAT-019: played rounds of the word games and recently seen words. Expand-only: two new tables.
-- Rollback (manual, only if needed): DROP TABLE "game_rounds"; DROP TABLE "game_word_seen";

CREATE TABLE IF NOT EXISTS "game_rounds" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "game" TEXT NOT NULL,
  "word_ids" JSONB NOT NULL,
  "seed" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'started',
  "words_done" INTEGER NOT NULL DEFAULT 0,
  "moves" INTEGER,
  "duration_ms" INTEGER,
  "xp_awarded" INTEGER NOT NULL DEFAULT 0,
  "xp_earned" INTEGER NOT NULL DEFAULT 0,
  "reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "game_rounds_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "game_rounds_user_id_completed_at_idx" ON "game_rounds"("user_id", "completed_at");

CREATE TABLE IF NOT EXISTS "game_word_seen" (
  "user_id" TEXT NOT NULL,
  "word_id" TEXT NOT NULL,
  "seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "game_word_seen_pkey" PRIMARY KEY ("user_id", "word_id"),
  CONSTRAINT "game_word_seen_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "game_word_seen_user_id_seen_at_idx" ON "game_word_seen"("user_id", "seen_at");

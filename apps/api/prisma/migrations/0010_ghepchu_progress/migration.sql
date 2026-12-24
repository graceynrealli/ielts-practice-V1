-- FEAT-022: Ghép chữ round state, hint wallet, topic stars and learned words. Expand-only.
-- Rollback (manual, only if needed): DROP TABLE "game_hint_wallets", "game_topic_stars", "game_words_learned"; ALTER TABLE "game_rounds" DROP COLUMN "state";

ALTER TABLE "game_rounds" ADD COLUMN IF NOT EXISTS "state" JSONB;

CREATE TABLE IF NOT EXISTS "game_hint_wallets" (
  "user_id" TEXT NOT NULL,
  "balance" INTEGER NOT NULL DEFAULT 5,
  "last_gift_at" TIMESTAMP(3),
  "last_gift_day" INTEGER,
  CONSTRAINT "game_hint_wallets_pkey" PRIMARY KEY ("user_id"),
  CONSTRAINT "game_hint_wallets_balance_check" CHECK ("balance" >= 0),
  CONSTRAINT "game_hint_wallets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "game_topic_stars" (
  "user_id" TEXT NOT NULL,
  "topic_key" TEXT NOT NULL,
  "stars" INTEGER NOT NULL,
  CONSTRAINT "game_topic_stars_pkey" PRIMARY KEY ("user_id", "topic_key"),
  CONSTRAINT "game_topic_stars_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "game_words_learned" (
  "user_id" TEXT NOT NULL,
  "word_id" TEXT NOT NULL,
  CONSTRAINT "game_words_learned_pkey" PRIMARY KEY ("user_id", "word_id"),
  CONSTRAINT "game_words_learned_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

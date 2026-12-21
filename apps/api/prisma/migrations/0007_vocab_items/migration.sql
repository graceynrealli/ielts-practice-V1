-- FEAT-019 / ADR 0004: vocabulary for word games. Expand-only: one new table, nothing existing changes.
-- Rollback (manual, only if needed): DROP TABLE "vocab_items";

CREATE TABLE IF NOT EXISTS "vocab_items" (
  "id" TEXT NOT NULL,
  "word" TEXT NOT NULL,
  "pos" TEXT NOT NULL,
  "meaning_vi" TEXT NOT NULL,
  "level" TEXT NOT NULL,
  "topic_key" TEXT NOT NULL,
  "example_en" TEXT NOT NULL,
  "word_length" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "source" TEXT NOT NULL DEFAULT 'self-written',
  "reviewed_by" TEXT,
  "row_version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "vocab_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vocab_items_level_check" CHECK ("level" IN ('A1','A2','B1','B2','C1','C2')),
  CONSTRAINT "vocab_items_status_check" CHECK ("status" IN ('draft','in_review','published')),
  CONSTRAINT "vocab_items_word_check" CHECK ("word" ~ '^[a-z]+$')
);

CREATE UNIQUE INDEX IF NOT EXISTS "vocab_items_word_key" ON "vocab_items"("word");
CREATE INDEX IF NOT EXISTS "vocab_items_status_level_word_length_idx" ON "vocab_items"("status", "level", "word_length");
CREATE INDEX IF NOT EXISTS "vocab_items_topic_key_idx" ON "vocab_items"("topic_key");

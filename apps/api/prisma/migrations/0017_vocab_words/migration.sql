-- Words for more programs than the letter games (FEAT-038 R9): a draft needs only the word and its meaning.
ALTER TABLE "vocab_items" ADD COLUMN "ipa" TEXT NOT NULL DEFAULT '';
ALTER TABLE "vocab_items" ALTER COLUMN "pos" DROP NOT NULL;
ALTER TABLE "vocab_items" ALTER COLUMN "level" DROP NOT NULL;
ALTER TABLE "vocab_items" ALTER COLUMN "topic_key" DROP NOT NULL;
ALTER TABLE "vocab_items" ALTER COLUMN "example_en" SET DEFAULT '';
ALTER TABLE "vocab_items" ADD CONSTRAINT "vocab_items_published_check"
    CHECK ("status" = 'draft' OR ("pos" IS NOT NULL AND "level" IS NOT NULL AND "topic_key" IS NOT NULL));

CREATE TABLE "vocab_item_programs" (
    "vocab_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    CONSTRAINT "vocab_item_programs_pkey" PRIMARY KEY ("vocab_id", "program_id"),
    CONSTRAINT "vocab_item_programs_vocab_id_fkey" FOREIGN KEY ("vocab_id") REFERENCES "vocab_items"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "vocab_item_programs_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "vocab_item_programs_program_id_idx" ON "vocab_item_programs"("program_id");

-- Words so far were written for IELTS learners.
INSERT INTO "vocab_item_programs" ("vocab_id", "program_id") SELECT "id", 'ielts' FROM "vocab_items";

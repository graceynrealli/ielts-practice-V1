-- FEAT-038 R9: a word may be a phrase, with spaces, hyphens and apostrophes, up to 40 characters.
-- The same rule as vocabNewWordSchema in packages/shared. Expand: every row the old check let in,
-- up to 40 characters, still passes. The letter games pick their own words in code (R10).
-- Rollback (only if needed): the old check cannot come back while phrases exist, so first find them
-- (SELECT "id", "word" FROM "vocab_items" WHERE "word" !~ '^[a-z]+$';), export and remove them, then
-- ALTER TABLE "vocab_items" DROP CONSTRAINT "vocab_items_word_check",
--   ADD CONSTRAINT "vocab_items_word_check" CHECK ("word" ~ '^[a-z]+$');
ALTER TABLE "vocab_items" DROP CONSTRAINT "vocab_items_word_check",
    ADD CONSTRAINT "vocab_items_word_check"
    CHECK ("word" ~ '^[a-z]+([ ''-][a-z]+)*$' AND char_length("word") <= 40);

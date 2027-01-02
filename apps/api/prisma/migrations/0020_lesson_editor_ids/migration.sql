-- Who wrote the content of a version: the writer may not publish it (FEAT-023 R4).
-- Additive with a default, so the previous release keeps working and rolling the code back needs no schema change.
-- To remove the column: ALTER TABLE "lesson_versions" DROP COLUMN "editor_ids";
ALTER TABLE "lesson_versions" ADD COLUMN "editor_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Older versions only know their last author (accepted approximation).
UPDATE "lesson_versions" SET "editor_ids" = ARRAY["author_id"] WHERE "author_id" IS NOT NULL;

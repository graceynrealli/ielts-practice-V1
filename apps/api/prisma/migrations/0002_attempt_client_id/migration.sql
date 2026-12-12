-- AlterTable (expand step: nullable column, no backfill needed)
ALTER TABLE "attempts" ADD COLUMN "client_attempt_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "attempts_user_id_client_attempt_id_key" ON "attempts"("user_id", "client_attempt_id");

-- Rollback (manual, reversible):
--   DROP INDEX "attempts_user_id_client_attempt_id_key";
--   ALTER TABLE "attempts" DROP COLUMN "client_attempt_id";

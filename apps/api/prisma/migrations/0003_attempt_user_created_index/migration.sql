-- CreateIndex (expand step: additive, safe to run online for MVP-size tables)
CREATE INDEX "attempts_user_id_created_at_idx" ON "attempts"("user_id", "created_at");

-- Rollback (manual, reversible):
--   DROP INDEX "attempts_user_id_created_at_idx";

-- FEAT-032: the bonus of the first eligible ván of the day.
-- Expand-only: defaulted and nullable columns, so the previous API version keeps working.
ALTER TABLE "game_rounds"
  ADD COLUMN "xp_bonus" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "bonus_in_cap" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "bonus_day" TEXT;

-- One bonus per learner and Vietnam day. Prisma cannot express a partial index.
CREATE UNIQUE INDEX "game_rounds_user_bonus_day_key" ON "game_rounds" ("user_id", "bonus_day") WHERE "bonus_day" IS NOT NULL;

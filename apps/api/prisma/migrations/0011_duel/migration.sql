-- FEAT-024: online Ghép chữ duel. Expand-only.
-- Rollback (manual, only if needed): DROP TABLE "duel_rooms", "duel_matches", "duel_profiles", "duel_blocks", "duel_reports";

CREATE TABLE IF NOT EXISTS "duel_rooms" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "player_a" TEXT,
  "player_b" TEXT,
  "state" JSONB NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "duel_rooms_pkey" PRIMARY KEY ("id")
);
-- A code may be used again once its room is over.
CREATE UNIQUE INDEX IF NOT EXISTS "duel_rooms_open_code_key" ON "duel_rooms" ("code") WHERE "status" NOT IN ('closed', 'expired');
CREATE INDEX IF NOT EXISTS "duel_rooms_player_a_idx" ON "duel_rooms" ("player_a");
CREATE INDEX IF NOT EXISTS "duel_rooms_player_b_idx" ON "duel_rooms" ("player_b");

CREATE TABLE IF NOT EXISTS "duel_matches" (
  "match_id" TEXT NOT NULL,
  "room_id" TEXT NOT NULL,
  "player_a" TEXT NOT NULL,
  "player_b" TEXT NOT NULL,
  "winner_seat" INTEGER,
  "end_reason" TEXT NOT NULL,
  "words" JSONB NOT NULL,
  "started_at" TIMESTAMP(3) NOT NULL,
  "ended_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "duel_matches_pkey" PRIMARY KEY ("match_id")
);
CREATE INDEX IF NOT EXISTS "duel_matches_player_a_idx" ON "duel_matches" ("player_a");
CREATE INDEX IF NOT EXISTS "duel_matches_player_b_idx" ON "duel_matches" ("player_b");

CREATE TABLE IF NOT EXISTS "duel_profiles" (
  "user_id" TEXT NOT NULL,
  "nickname" TEXT NOT NULL,
  CONSTRAINT "duel_profiles_pkey" PRIMARY KEY ("user_id"),
  CONSTRAINT "duel_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "duel_blocks" (
  "blocker_id" TEXT NOT NULL,
  "blocked_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "duel_blocks_pkey" PRIMARY KEY ("blocker_id", "blocked_id"),
  CONSTRAINT "duel_blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "duel_blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "duel_blocks_blocked_id_idx" ON "duel_blocks" ("blocked_id");

CREATE TABLE IF NOT EXISTS "duel_reports" (
  "id" TEXT NOT NULL,
  "reporter_id" TEXT NOT NULL,
  "reported_id" TEXT NOT NULL,
  "match_id" TEXT NOT NULL,
  "reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "duel_reports_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "duel_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "duel_reports_reported_id_fkey" FOREIGN KEY ("reported_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "duel_reports_reporter_id_idx" ON "duel_reports" ("reporter_id");
CREATE INDEX IF NOT EXISTS "duel_reports_reported_id_idx" ON "duel_reports" ("reported_id");

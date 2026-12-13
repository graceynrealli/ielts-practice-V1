-- FEAT-016: admin password login. Expand-only: one new table, nothing existing changes.
-- Rollback (manual, only if needed): DROP TABLE "password_credentials";

CREATE TABLE IF NOT EXISTS "password_credentials" (
  "user_id" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "failed_count" INTEGER NOT NULL DEFAULT 0,
  "locked_until" TIMESTAMP(3),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "password_credentials_pkey" PRIMARY KEY ("user_id"),
  CONSTRAINT "password_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "password_credentials_username_key" ON "password_credentials"("username");

-- FEAT-032: game XP the admin configures. No row means the defaults in packages/shared.
-- Expand-only: the previous API version keeps working on the migrated schema.
CREATE TABLE "game_xp_config" (
    "id" INTEGER NOT NULL,
    "config" JSONB NOT NULL,
    "row_version" INTEGER NOT NULL,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "game_xp_config_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "game_xp_config_single_row" CHECK ("id" = 1)
);

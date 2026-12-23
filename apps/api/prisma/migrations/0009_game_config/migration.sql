-- Admin settings per game. No row means the default style.
CREATE TABLE "game_config" (
    "game" TEXT NOT NULL,
    "style" TEXT NOT NULL,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_config_pkey" PRIMARY KEY ("game")
);

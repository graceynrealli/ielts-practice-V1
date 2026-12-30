-- Vocabulary course (FEAT-031).
CREATE TABLE "course_decks" (
    "id" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "course_decks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "course_lessons" (
    "id" TEXT NOT NULL,
    "deck_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "draft" JSONB,
    "published" JSONB,
    "draft_title" TEXT,
    "draft_cards" INTEGER,
    "published_title" TEXT,
    "published_cards" INTEGER,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 0,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_lessons_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "course_lessons_deck_id_order_key" ON "course_lessons"("deck_id", "order");

ALTER TABLE "course_lessons" ADD CONSTRAINT "course_lessons_deck_id_fkey"
    FOREIGN KEY ("deck_id") REFERENCES "course_decks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "course_progress" (
    "user_id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "xp_awarded" INTEGER NOT NULL DEFAULT 0,
    "passed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_progress_pkey" PRIMARY KEY ("user_id","lesson_id","mode")
);

ALTER TABLE "course_progress" ADD CONSTRAINT "course_progress_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

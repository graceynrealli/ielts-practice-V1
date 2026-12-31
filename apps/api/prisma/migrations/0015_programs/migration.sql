-- Programs, groups, placements and level scales (FEAT-038, ADR 0007).
CREATE TABLE "level_scales" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "level_scales_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "levels" (
    "scale_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    CONSTRAINT "levels_pkey" PRIMARY KEY ("scale_id", "code"),
    CONSTRAINT "levels_scale_id_fkey" FOREIGN KEY ("scale_id") REFERENCES "level_scales"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "programs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "level_scale_id" TEXT,
    "sort_order" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "system" BOOLEAN NOT NULL DEFAULT false,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "programs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "programs_status_check" CHECK ("status" IN ('draft', 'open', 'hidden')),
    CONSTRAINT "programs_level_scale_id_fkey" FOREIGN KEY ("level_scale_id") REFERENCES "level_scales"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "programs_level_scale_id_idx" ON "programs"("level_scale_id");

CREATE TABLE "program_groups" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "program_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "sort_order" INTEGER NOT NULL,
    -- The deck that card lessons placed here belong to (at most one per group).
    "deck_id" TEXT,
    CONSTRAINT "program_groups_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "program_groups_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "program_groups_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "course_decks"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "program_groups_program_id_code_key" ON "program_groups"("program_id", "code");
CREATE UNIQUE INDEX "program_groups_program_id_id_key" ON "program_groups"("program_id", "id");
CREATE INDEX "program_groups_deck_id_idx" ON "program_groups"("deck_id");

-- Where a lesson or a card lesson appears. A unit sits at most once in a program.
CREATE TABLE "program_units" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "program_id" TEXT NOT NULL,
    "group_id" TEXT NOT NULL,
    "lesson_id" TEXT,
    "card_lesson_id" TEXT,
    "level_code" TEXT,
    "position" INTEGER NOT NULL,
    CONSTRAINT "program_units_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "program_units_one_unit_check" CHECK (num_nonnulls("lesson_id", "card_lesson_id") = 1),
    -- Also keeps the group inside the program. A group with units cannot be removed.
    CONSTRAINT "program_units_program_id_group_id_fkey" FOREIGN KEY ("program_id", "group_id") REFERENCES "program_groups"("program_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "program_units_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "program_units_card_lesson_id_fkey" FOREIGN KEY ("card_lesson_id") REFERENCES "course_lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "program_units_program_id_lesson_id_key" ON "program_units"("program_id", "lesson_id");
CREATE UNIQUE INDEX "program_units_program_id_card_lesson_id_key" ON "program_units"("program_id", "card_lesson_id");
CREATE INDEX "program_units_program_id_group_id_position_idx" ON "program_units"("program_id", "group_id", "position");
CREATE INDEX "program_units_lesson_id_idx" ON "program_units"("lesson_id");
CREATE INDEX "program_units_card_lesson_id_idx" ON "program_units"("card_lesson_id");

-- A deck of a program without CEFR levels has no level; learners do not see it (R12).
ALTER TABLE "course_decks" ALTER COLUMN "level" DROP NOT NULL;

-- Data: what learners see today, described in the new tables. Lessons, decks and progress keep their ids.
INSERT INTO "level_scales" ("id", "name") VALUES ('cefr', 'CEFR');
INSERT INTO "levels" ("scale_id", "code", "name", "sort_order")
SELECT 'cefr', code, code, ord FROM unnest(ARRAY['A1','A2','B1','B2','C1','C2']) WITH ORDINALITY AS l(code, ord);

INSERT INTO "programs" ("id", "name", "level_scale_id", "sort_order", "status", "system") VALUES
    ('grammar', 'Ngữ pháp', 'cefr', 1, 'open', true),
    ('cefr', 'Từ vựng CEFR', 'cefr', 2, 'open', true),
    ('ielts', 'IELTS', 'cefr', 3, 'open', true);

INSERT INTO "program_groups" ("program_id", "code", "name", "sort_order")
SELECT p.id, lower(l.code), l.name, l.sort_order FROM "levels" l CROSS JOIN (VALUES ('grammar'), ('cefr')) AS p(id);
INSERT INTO "program_groups" ("program_id", "code", "name", "sort_order") VALUES
    ('ielts', 'listening', 'Listening', 1),
    ('ielts', 'reading', 'Reading', 2),
    ('ielts', 'writing', 'Writing', 3),
    ('ielts', 'speaking', 'Speaking', 4),
    ('ielts', 'chung', 'Chung', 5);

-- The first deck of a level belongs to the level's group; each further deck of that level gets its own group.
CREATE TEMPORARY TABLE "deck_groups" AS
SELECT id AS deck_id, level, title, "order",
       CASE WHEN row_number() OVER (PARTITION BY level ORDER BY "order", id) = 1
            THEN lower(level)
            -- A group code is at most 40 characters: a longer one is cut and told apart by a hash.
            WHEN length(lower(level) || '-' || id) <= 40 THEN lower(level) || '-' || id
            ELSE regexp_replace(left(lower(level) || '-' || id, 31), '-+$', '') || '-' || left(md5(id), 8)
       END AS code
  FROM "course_decks";
UPDATE "program_groups" g SET "deck_id" = d.deck_id FROM "deck_groups" d WHERE g.program_id = 'cefr' AND g.code = d.code;
INSERT INTO "program_groups" ("program_id", "code", "name", "sort_order", "deck_id")
SELECT 'cefr', d.code, left(d.title, 60), l.sort_order, d.deck_id
  FROM "deck_groups" d JOIN "levels" l ON l.scale_id = 'cefr' AND l.code = d.level
 WHERE d.code <> lower(d.level);

-- Learners are served the published content, which a file update may have moved without touching the lesson's columns.
CREATE TEMPORARY TABLE "served_lessons" AS
SELECT l.id,
       COALESCE(v.content ->> 'level', l.level) AS level,
       COALESCE((v.content ->> 'order')::integer, l."order") AS "order",
       CASE WHEN v.id IS NULL THEN l.tracks
            ELSE ARRAY(SELECT jsonb_array_elements_text(COALESCE(v.content -> 'tracks', '["grammar", "cefr"]'::jsonb)))
       END AS tracks
  FROM "lessons" l
  LEFT JOIN "lesson_versions" v ON v.lesson_id = l.id AND v.number = l.published_number;

INSERT INTO "program_units" ("program_id", "group_id", "lesson_id", "level_code", "position")
SELECT g.program_id, g.id, t.id, t.level, t."order"
  FROM (SELECT DISTINCT id, level, "order", unnest(tracks) AS track FROM "served_lessons") t
  JOIN "program_groups" g
    ON g.program_id = t.track AND g.code = CASE WHEN t.track = 'ielts' THEN 'chung' ELSE lower(t.level) END;

DROP TABLE "served_lessons";

INSERT INTO "program_units" ("program_id", "group_id", "card_lesson_id", "level_code", "position")
SELECT g.program_id, g.id, c.id, d.level, c."order"
  FROM "course_lessons" c
  JOIN "deck_groups" d ON d.deck_id = c.deck_id
  JOIN "program_groups" g ON g.program_id = 'cefr' AND g.deck_id = c.deck_id;

DROP TABLE "deck_groups";

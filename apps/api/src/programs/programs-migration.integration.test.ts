import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { lessonSchema, type CourseCard, type Lesson } from "@ielts/shared";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaCmsStore } from "../cms/prisma-cms-store";
import type { CmsStore } from "../cms/cms-store";
import type { AppConfig } from "../config";
import { CourseService } from "../course/course.service";
import { PrismaCourseStore } from "../course/prisma-course-store";
import { LessonsService, readLessonFiles } from "../lessons/lessons.service";
import type { Store } from "../store/store";
import type { ProgramStore } from "./program-store";

const API_DIR = join(__dirname, "../..");
const LESSONS_DIR = join(API_DIR, "../../content/lessons");
const MIGRATIONS_DIR = join(API_DIR, "prisma/migrations");
const MIGRATION = "0015_programs";
const TRACKS = ["grammar", "cefr", "ielts"] as const;

type Placement = { program: string; group: string; level: string | null; position: number; unit: string };

// Runs only when DATABASE_URL points at a Postgres where the user may create databases.
/** A deck whose group code and name would not fit the limits of the group form (40 and 60 characters). */
const LONG_DECK = "tu-vung-rat-dai-ve-moi-truong-va-cuoc-song";
const LONG_GROUP = `${`c1-${LONG_DECK}`.slice(0, 31).replace(/-+$/, "")}-${createHash("md5").update(LONG_DECK).digest("hex").slice(0, 8)}`;

const titleOf = (id: string): string => (id === LONG_DECK ? `Bộ ${id} ${"rất dài ".repeat(3)}`.trim() : `Bộ ${id}`);

describe.skipIf(!process.env["DATABASE_URL"])("migration 0015_programs (postgres)", () => {
  const serverUrl = process.env["DATABASE_URL"] ?? "postgresql://unused@localhost/unused";
  const name = `programs_mig_${Date.now().toString(36)}`;
  const url = Object.assign(new URL(serverUrl), { pathname: `/${name}` }).toString();
  let admin: PrismaClient;
  let db: PrismaClient;
  let cms: PrismaCmsStore;
  let courses: PrismaCourseStore;
  /** The published, not archived lessons. */
  let served: Lesson[];

  const apply = (migration: string): void => {
    execFileSync("npx", ["prisma", "db", "execute", "--url", url, "--file", join(MIGRATIONS_DIR, migration, "migration.sql")], {
      cwd: API_DIR,
      stdio: "pipe",
    });
  };

  /** What the previous release answered on /roadmap: the published content, filtered by `tracks`. */
  const oldRoadmap = (served: readonly Lesson[]) =>
    TRACKS.map((track) => {
      const inTrack = served
        .filter((l) => l.tracks.includes(track))
        .sort((a, b) => a.level.localeCompare(b.level) || a.order - b.order);
      const levels = [...new Set(inTrack.map((l) => l.level))].map((level) => ({
        level,
        lessons: inTrack.filter((l) => l.level === level).map(({ id, slug, title, order }) => ({ id, slug, title, order })),
      }));
      return { track, levels };
    });

  const decks = () => new CourseService(courses, null as unknown as Store, cms, null as unknown as ProgramStore).decks();

  /** Writes a published lesson the way the previous release stored it: nothing about programs. */
  const insertOld = async (content: Lesson, { level, order, tracks }: Pick<Lesson, "level" | "order" | "tracks">): Promise<void> => {
    await db.lesson.create({ data: { id: content.id, slug: content.slug, publishedNumber: 1, level, order, tracks } });
    await db.lessonVersion.create({ data: { lessonId: content.id, number: 1, status: "published", content } });
  };

  const placements = (column: "lesson_id" | "card_lesson_id"): Promise<Placement[]> =>
    db.$queryRawUnsafe<Placement[]>(
      `SELECT g.program_id AS program, g.code AS group, u.level_code AS level, u.position, u.${column} AS unit
         FROM program_units u JOIN program_groups g ON g.id = u.group_id AND g.program_id = u.program_id
        WHERE u.${column} IS NOT NULL ORDER BY 1, 2, 4, 5`,
    );

  beforeAll(async () => {
    admin = new PrismaClient({ datasourceUrl: serverUrl });
    await admin.$executeRawUnsafe(`CREATE DATABASE ${name}`);
    const earlier = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name < MIGRATION)
      .map((entry) => entry.name)
      .sort();
    for (const migration of earlier) apply(migration);
    // Later columns that the current stores read; neither depends on the migration under test.
    apply("0016_card_review");
    apply("0020_lesson_editor_ids");

    process.env["DATABASE_URL"] = url;
    db = new PrismaClient();
    cms = new PrismaCmsStore();
    courses = new PrismaCourseStore();
    const [archived, updated, ...others] = readLessonFiles(LESSONS_DIR);
    for (const lesson of others) await insertOld(lesson, lesson);
    // An archived lesson keeps its place, so that restoring it brings it back where it was.
    await insertOld(archived!, archived!);
    await cms.setArchived(archived!.id, true);
    // `content update` publishes a moved file without touching the lesson's columns.
    await insertOld({ ...updated!, order: 99 }, updated!);
    served = [{ ...updated!, order: 99 }, ...others];

    // Two decks in one level and one in another: a group holds only one deck.
    const card: CourseCard = { word: "cat", pos: "noun", ipa: "kæt", meaningVi: "mèo", examples: [{ en: "A cat.", vi: "Con mèo." }] };
    const content = { title: "Bài 1", cards: [card, card, card, card] };
    for (const [id, level, order] of [["a1-basic", "A1", 1], ["a1-more", "A1", 2], ["b1-basic", "B1", 1], ["c1-first", "C1", 1], [LONG_DECK, "C1", 2]] as const) {
      await db.$executeRaw`INSERT INTO course_decks (id, level, title, "order") VALUES (${id}, ${level}, ${titleOf(id)}, ${order})`;
      await courses.saveDrafts({ id, level, title: titleOf(id), order }, false, [1, 2].map((n) => ({ id: `${id}-${n}`, order: n, content })), "tester");
      await courses.change(`${id}-1`, 1, "publish", "tester");
    }
  }, 120_000);

  afterAll(async () => {
    await Promise.all([db?.$disconnect(), cms?.onModuleDestroy(), courses?.onModuleDestroy()]);
    process.env["DATABASE_URL"] = serverUrl;
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.$disconnect();
  });

  it("AC11 moves lessons and card lessons into the three programs without changing what learners see", async () => {
    const decksBefore = await decks();
    const lessons = (await db.lessonVersion.findMany()).map((v) => lessonSchema.parse(v.content));
    apply(MIGRATION);

    const service = new LessonsService({ lessonsDir: LESSONS_DIR } as AppConfig, cms as CmsStore);
    await service.refresh();
    expect(TRACKS.map((track) => service.roadmap(track))).toEqual(oldRoadmap(served));
    for (const lesson of served) expect(service.findBySlug(lesson.slug)).toEqual(lesson);
    expect(await decks()).toEqual(decksBefore);

    const expected = lessons
      .flatMap((l) =>
        l.tracks.map((program) => ({
          program,
          group: program === "ielts" ? "chung" : l.level.toLowerCase(),
          level: l.level,
          position: l.order,
          unit: l.id,
        })),
      )
      .sort((a, b) => a.program.localeCompare(b.program) || a.group.localeCompare(b.group) || a.position - b.position || a.unit.localeCompare(b.unit));
    expect(await placements("lesson_id")).toEqual(expected);

    expect((await placements("card_lesson_id")).map((p) => `${p.program}/${p.group}/${p.level}/${p.position}/${p.unit}`)).toEqual([
      "cefr/a1/A1/1/a1-basic-1",
      "cefr/a1/A1/2/a1-basic-2",
      "cefr/a1-a1-more/A1/1/a1-more-1",
      "cefr/a1-a1-more/A1/2/a1-more-2",
      "cefr/b1/B1/1/b1-basic-1",
      "cefr/b1/B1/2/b1-basic-2",
      "cefr/c1/C1/1/c1-first-1",
      "cefr/c1/C1/2/c1-first-2",
      `cefr/${LONG_GROUP}/C1/1/${LONG_DECK}-1`,
      `cefr/${LONG_GROUP}/C1/2/${LONG_DECK}-2`,
    ]);
  }, 60_000);

  it("keeps the codes and names of the new groups within what the group form accepts", async () => {
    const [longest] = await db.$queryRawUnsafe<{ code: number; name: number }[]>(
      `SELECT max(length(code))::int AS code, max(length(name))::int AS name FROM program_groups`,
    );
    expect(longest).toEqual({ code: 40, name: 60 });
  });

  it("creates the programs, their groups and the CEFR scale", async () => {
    const rows = await db.$queryRawUnsafe<{ id: string; name: string; scale: string; status: string; system: boolean; groups: string }[]>(
      `SELECT p.id, p.name, p.level_scale_id AS scale, p.status, p.system,
              string_agg(g.code || ':' || COALESCE(g.deck_id, ''), ' ' ORDER BY g.sort_order, g.code) AS groups
         FROM programs p JOIN program_groups g ON g.program_id = p.id GROUP BY p.id ORDER BY p.sort_order`,
    );
    const open = { scale: "cefr", status: "open", system: true };
    expect(rows).toEqual([
      { id: "grammar", name: "Ngữ pháp", ...open, groups: "a1: a2: b1: b2: c1: c2:" },
      { id: "cefr", name: "Từ vựng CEFR", ...open, groups: `a1:a1-basic a1-a1-more:a1-more a2: b1:b1-basic b2: c1:c1-first ${LONG_GROUP}:${LONG_DECK} c2:` },
      { id: "ielts", name: "IELTS", ...open, groups: "listening: reading: writing: speaking: chung:" },
    ]);
    const levels = await db.$queryRawUnsafe<{ codes: string }[]>(
      `SELECT string_agg(code, ' ' ORDER BY sort_order) AS codes FROM levels WHERE scale_id = 'cefr'`,
    );
    expect(levels).toEqual([{ codes: "A1 A2 B1 B2 C1 C2" }]);
  });
});

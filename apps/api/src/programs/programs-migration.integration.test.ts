import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { CourseCard } from "@ielts/shared";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaCmsStore } from "../cms/prisma-cms-store";
import type { CmsStore } from "../cms/cms-store";
import type { AppConfig } from "../config";
import { CourseService } from "../course/course.service";
import { PrismaCourseStore } from "../course/prisma-course-store";
import { LessonsService } from "../lessons/lessons.service";
import type { Store } from "../store/store";

const API_DIR = join(__dirname, "../..");
const LESSONS_DIR = join(API_DIR, "../../content/lessons");
const MIGRATIONS_DIR = join(API_DIR, "prisma/migrations");
const MIGRATION = "0015_programs";
const TRACKS = ["grammar", "cefr", "ielts"] as const;

type Placement = { program: string; group: string; level: string | null; position: number; unit: string };

// Runs only when DATABASE_URL points at a Postgres where the user may create databases.
describe.skipIf(!process.env["DATABASE_URL"])("migration 0015_programs (postgres)", () => {
  const serverUrl = process.env["DATABASE_URL"] ?? "postgresql://unused@localhost/unused";
  const name = `programs_mig_${Date.now().toString(36)}`;
  const url = Object.assign(new URL(serverUrl), { pathname: `/${name}` }).toString();
  let admin: PrismaClient;
  let db: PrismaClient;
  let cms: PrismaCmsStore;
  let courses: PrismaCourseStore;

  const apply = (migration: string): void => {
    execFileSync("npx", ["prisma", "db", "execute", "--url", url, "--file", join(MIGRATIONS_DIR, migration, "migration.sql")], {
      cwd: API_DIR,
      stdio: "pipe",
    });
  };

  /** What learners get from /roadmap (all three tabs) and /course/decks. */
  const learnerView = async (): Promise<unknown> => {
    const lessons = new LessonsService({ lessonsDir: LESSONS_DIR } as AppConfig, cms as CmsStore);
    await lessons.refresh();
    const course = new CourseService(courses, null as unknown as Store, cms);
    return { roadmap: TRACKS.map((track) => lessons.roadmap(track)), decks: await course.decks() };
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

    process.env["DATABASE_URL"] = url;
    db = new PrismaClient();
    cms = new PrismaCmsStore();
    courses = new PrismaCourseStore();
    await new LessonsService({ lessonsDir: LESSONS_DIR } as AppConfig, cms).seed(cms);
    // An archived lesson keeps its place, so that restoring it brings it back where it was.
    await cms.setArchived((await cms.listLessons())[0]!.id, true);

    // Two decks in one level and one in another: a group holds only one deck.
    const card: CourseCard = { word: "cat", pos: "noun", ipa: "kæt", meaningVi: "mèo", examples: [{ en: "A cat.", vi: "Con mèo." }] };
    const content = { title: "Bài 1", cards: [card, card, card, card] };
    for (const [id, level, order] of [["a1-basic", "A1", 1], ["a1-more", "A1", 2], ["b1-basic", "B1", 1]] as const) {
      await db.$executeRaw`INSERT INTO course_decks (id, level, title, "order") VALUES (${id}, ${level}, ${`Bộ ${id}`}, ${order})`;
      await courses.saveDrafts({ id, level, title: `Bộ ${id}`, order }, false, [1, 2].map((n) => ({ id: `${id}-${n}`, order: n, content })), "tester");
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
    const before = await learnerView();
    const lessons = await cms.listLessons();
    apply(MIGRATION);
    expect(await learnerView()).toEqual(before);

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
    ]);
  }, 60_000);

  it("creates the programs, their groups and the CEFR scale", async () => {
    const rows = await db.$queryRawUnsafe<{ id: string; name: string; scale: string; status: string; system: boolean; groups: string }[]>(
      `SELECT p.id, p.name, p.level_scale_id AS scale, p.status, p.system,
              string_agg(g.code || ':' || COALESCE(g.deck_id, ''), ' ' ORDER BY g.sort_order, g.code) AS groups
         FROM programs p JOIN program_groups g ON g.program_id = p.id GROUP BY p.id ORDER BY p.sort_order`,
    );
    const open = { scale: "cefr", status: "open", system: true };
    expect(rows).toEqual([
      { id: "grammar", name: "Ngữ pháp", ...open, groups: "a1: a2: b1: b2: c1: c2:" },
      { id: "cefr", name: "Từ vựng CEFR", ...open, groups: "a1:a1-basic a1-a1-more:a1-more a2: b1:b1-basic b2: c1: c2:" },
      { id: "ielts", name: "IELTS", ...open, groups: "listening: reading: writing: speaking: chung:" },
    ]);
    const levels = await db.$queryRawUnsafe<{ codes: string }[]>(
      `SELECT string_agg(code, ' ' ORDER BY sort_order) AS codes FROM levels WHERE scale_id = 'cefr'`,
    );
    expect(levels).toEqual([{ codes: "A1 A2 B1 B2 C1 C2" }]);
  });
});

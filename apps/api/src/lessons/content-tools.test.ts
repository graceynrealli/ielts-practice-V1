import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { lessonSchema } from "@ielts/shared";
import type { AppConfig } from "../config";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { exportPublished, fillDifficulty, migrateDifficulty } from "./content-tools";
import { LessonsService } from "./lessons.service";

const ex = (extra: object = {}) => ({ type: "fill", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }], ...extra });
const lesson = (id: string, order: number, exercises: unknown[]) => ({
  id, slug: id, title: id, level: "A1", order, version: 1, tracks: ["grammar", "cefr"], sections: [{ type: "text", body: "x" }], exercises,
});

const publish = async (store: MemoryCmsStore, content: { id: string; slug: string; level: string; order: number; tracks: string[] }) => {
  await store.insertLesson({ id: content.id, slug: content.slug, level: content.level, order: content.order, tracks: content.tracks });
  const version = await store.insertVersion({ lessonId: content.id, status: "draft", content, authorId: "someone" });
  await store.publishVersion(content.id, version.number, version.rowVersion, new Date());
};

describe("fillDifficulty", () => {
  it("assigns by rule D1 and keeps what an author set", () => {
    const { content, filled } = fillDifficulty(lesson("a", 1, [ex(), ex({ difficulty: "hard" }), ex()]));
    expect(filled).toBe(true);
    expect((content as { exercises: { difficulty: string }[] }).exercises.map((e) => e.difficulty)).toEqual(["easy", "hard", "hard"]);
  });
  it("returns the same object when nothing is missing, and ignores non-lessons", () => {
    const done = lesson("a", 1, [ex({ difficulty: "easy" })]);
    expect(fillDifficulty(done)).toEqual({ content: done, filled: false });
    expect(fillDifficulty(null).filled).toBe(false);
    expect(fillDifficulty({ exercises: "x" }).filled).toBe(false);
  });
});

describe("content tools", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "tools-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  describe("seed", () => {
    it("running it twice adds nothing the second time and never overwrites an edited lesson", async () => {
      const source = lesson("a1-01-a", 1, [ex({ difficulty: "easy" }), ex({ difficulty: "medium" }), ex({ difficulty: "hard" })]);
      writeFileSync(join(dir, "a1-01-a.json"), JSON.stringify(source));
      const store = new MemoryCmsStore();
      const service = new LessonsService({ lessonsDir: dir } as AppConfig, store);
      expect(await service.seed(store)).toBe(1);

      // An editor changes the published lesson; the next seed must leave it alone.
      const draft = await store.insertVersion({ lessonId: "a1-01-a", status: "draft", content: { ...source, title: "Edited" }, authorId: "editor" });
      await store.publishVersion("a1-01-a", draft.number, draft.rowVersion, new Date());
      expect(await service.seed(store)).toBe(0);
      expect(await service.seed(store)).toBe(0);
      expect((await store.listVersions("a1-01-a")).map((v) => v.number)).toEqual([1, 2]);
      expect(await store.listPublished()).toEqual([{ ...source, title: "Edited" }]);
    });
  });

  describe("migrate-difficulty", () => {
    it("publishes a new version with difficulty for old lessons, leaves current ones, and is idempotent", async () => {
      const store = new MemoryCmsStore();
      const old = lesson("a1-01-old", 1, [ex(), ex(), ex(), ex(), ex()]);
      const current = lesson("a1-02-new", 2, [ex({ difficulty: "easy" })]);
      await publish(store, old);
      await publish(store, current);

      const first = await migrateDifficulty(store);
      expect(first).toEqual({ migrated: ["a1-01-old"], invalid: [] });
      const versions = await store.listVersions("a1-01-old");
      expect(versions.map((v) => [v.number, v.status, v.authorId])).toEqual([[1, "superseded", "someone"], [2, "published", null]]);
      const published = lessonSchema.parse(versions[1]?.content);
      expect(published.exercises.map((e) => e.difficulty)).toEqual(["easy", "easy", "medium", "medium", "hard"]);
      expect({ ...published, exercises: published.exercises.map((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== "difficulty"))) }).toEqual({ ...old, exercises: old.exercises });
      expect(await store.listVersions("a1-02-new")).toHaveLength(1);

      expect(await migrateDifficulty(store)).toEqual({ migrated: [], invalid: [] });
      expect(await store.listVersions("a1-01-old")).toHaveLength(2);
    });

    it("skips archived lessons and reports a lesson that still does not match the schema", async () => {
      const store = new MemoryCmsStore();
      const archived = lesson("a1-03-gone", 3, [ex()]);
      const broken = { ...lesson("a1-04-bad", 4, [ex()]), level: "Z9" };
      await publish(store, archived);
      await store.setArchived("a1-03-gone", true);
      await publish(store, broken);
      expect(await migrateDifficulty(store)).toEqual({ migrated: [], invalid: ["a1-04-bad"] });
      expect(await store.listVersions("a1-03-gone")).toHaveLength(1);
      expect(await store.listVersions("a1-04-bad")).toHaveLength(1);
    });

    it("keeps the lesson served by the API before and after the migration", async () => {
      const store = new MemoryCmsStore();
      await publish(store, lesson("a1-01-old", 1, [ex(), ex(), ex()]));
      const service = new LessonsService({ lessonsDir: dir } as AppConfig, store);
      await service.onModuleInit();
      const before = service.findBySlug("a1-01-old")?.exercises.map((e) => e.difficulty);
      await migrateDifficulty(store);
      await service.refresh();
      service.onModuleDestroy();
      expect(service.findBySlug("a1-01-old")?.exercises.map((e) => e.difficulty)).toEqual(before);
      expect(before).toEqual(["easy", "medium", "hard"]);
    });
  });

  describe("export", () => {
    it("writes difficulty on every exercise, even for a published lesson that predates it", async () => {
      const store = new MemoryCmsStore();
      await publish(store, lesson("a1-01-old", 1, [ex(), ex(), ex()]));
      await publish(store, lesson("a1-02-new", 2, [ex({ difficulty: "hard" })]));
      const out = join(dir, "out");
      expect((await exportPublished(store, out)).sort()).toEqual(["a1-01-old", "a1-02-new"]);
      expect(readdirSync(out).sort()).toEqual(["a1-01-old.json", "a1-02-new.json"]);
      const old = JSON.parse(readFileSync(join(out, "a1-01-old.json"), "utf8")) as { exercises: { difficulty: string }[] };
      expect(old.exercises.map((e) => e.difficulty)).toEqual(["easy", "medium", "hard"]);
      const current = JSON.parse(readFileSync(join(out, "a1-02-new.json"), "utf8")) as { exercises: { difficulty: string }[] };
      expect(current.exercises.map((e) => e.difficulty)).toEqual(["hard"]);
    });
  });
});

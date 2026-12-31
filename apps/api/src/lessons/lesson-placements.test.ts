import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { lessonSchema, type Lesson } from "@ielts/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { applySourceFields } from "../cms/source-fields";
import type { AppConfig } from "../config";
import { exportPublished } from "./content-tools";
import { updateFromFiles } from "./content-update";
import { LessonsService } from "./lessons.service";

const ID = "a1-01-placed";
const item = { prompt: "p", answers: ["a"], explanation: "e" };
const exercise = { type: "fill", title: "t", instruction: "i", difficulty: "easy", items: [item] };
const lesson = (patch: Partial<Lesson> = {}): Lesson =>
  lessonSchema.parse({
    id: ID, slug: ID, title: "T", level: "A1", order: 1, version: 1, tracks: ["grammar", "cefr"],
    sections: [{ type: "text", body: "h" }],
    exercises: [exercise, { ...exercise, difficulty: "medium" }, { ...exercise, difficulty: "hard" }],
    ...patch,
  });

describe("lessons read their place from the programs", () => {
  let dir: string;
  let store: MemoryCmsStore;
  let service: LessonsService;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), "lesson-places-"));
    store = new MemoryCmsStore();
    const content = lesson();
    await store.insertLesson({ id: ID, slug: ID, level: content.level, order: content.order, tracks: content.tracks });
    const version = await store.insertVersion({ lessonId: ID, status: "draft", content, authorId: null });
    await store.publishVersion(ID, version.number, version.rowVersion, new Date());
    service = new LessonsService({ lessonsDir: join(dir, "none") } as AppConfig, store);
    await service.refresh();
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("AC14 follows a placement that moved, without a new content version", async () => {
    const before = await store.publishedRevision();
    await store.placeLesson(ID, { level: "B1", order: 7, tracks: ["cefr"] });
    expect(await store.publishedRevision()).not.toBe(before);
    await service.refresh();

    expect(service.roadmap("grammar").levels).toEqual([]);
    expect(service.roadmap("cefr").levels).toEqual([{ level: "B1", lessons: [{ id: ID, slug: ID, title: "T", order: 7 }] }]);
    expect(service.findBySlug(ID)).toMatchObject({ level: "B1", order: 7, tracks: ["cefr"] });
  });

  it("orders and groups each tab by its own placement", async () => {
    vi.spyOn(store, "listPlacements").mockResolvedValue([
      { lessonId: ID, track: "grammar", level: "A2", position: 3 },
      { lessonId: ID, track: "ielts", level: "C1", position: 9 },
    ]);
    await store.placeLesson(ID, { level: "A2", order: 3, tracks: ["grammar", "ielts"] });
    await service.refresh();

    expect(service.roadmap("ielts").levels[0]).toMatchObject({ level: "C1", lessons: [{ order: 9 }] });
    expect(service.findById(ID)).toMatchObject({ level: "A2", order: 3, tracks: ["grammar", "ielts"] });
  });

  it("does not serve a lesson that has no place in the three tabs", async () => {
    await store.placeLesson(ID, { level: "A1", order: 1, tracks: [] });
    await service.refresh();

    expect(service.findBySlug(ID)).toBeUndefined();
    expect(service.exists(ID)).toBe(false);
  });

  it("AC11 exports level, order and tracks from the placements", async () => {
    await store.placeLesson(ID, { level: "A2", order: 4, tracks: ["cefr"] });
    await exportPublished(store, dir);

    expect(JSON.parse(readFileSync(join(dir, `${ID}.json`), "utf8"))).toMatchObject({ level: "A2", order: 4, tracks: ["cefr"] });
  });

  it("keeps a moved placement when content with the same fields is published again", async () => {
    await store.placeLesson(ID, { level: "B1", order: 7, tracks: ["cefr"] });
    await applySourceFields(store, (await store.getLesson(ID))!, lesson({ title: "New title" }));
    await service.refresh();

    expect(service.roadmap("cefr").levels[0]?.level).toBe("B1");
  });

  it("moves the placement when the published content changes level, order or tracks", async () => {
    await applySourceFields(store, (await store.getLesson(ID))!, lesson({ level: "A2", order: 5, tracks: ["cefr", "ielts"] }));
    await service.refresh();

    expect(service.roadmap("grammar").levels).toEqual([]);
    expect(service.roadmap("ielts").levels[0]).toMatchObject({ level: "A2", lessons: [{ order: 5 }] });
  });

  it("moves the placement when a newer lesson file changes it", async () => {
    await updateFromFiles(store, [lesson({ version: 2, level: "A2", order: 6 })]);
    await service.refresh();

    expect(service.roadmap("cefr").levels[0]).toMatchObject({ level: "A2", lessons: [{ order: 6 }] });
  });
});

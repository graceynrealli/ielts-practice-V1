import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Logger } from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppConfig } from "../config";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { LessonsService } from "./lessons.service";

type Fixture = { id: string; level: string; order: number; tracks?: string[] };

const lesson = ({ id, level, order, tracks }: Fixture) => ({
  id, slug: id, title: id, level, order, version: 1,
  ...(tracks ? { tracks } : {}),
  sections: [{ type: "text", body: "x" }],
  exercises: [{ type: "fill", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
});

describe("LessonsService.roadmap", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "lessons-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const build = (fixtures: Fixture[]) => {
    for (const f of fixtures) writeFileSync(join(dir, `${f.id}.json`), JSON.stringify(lesson(f)));
    return new LessonsService({ lessonsDir: dir } as AppConfig);
  };

  const ids = (service: LessonsService, track: "grammar" | "cefr" | "ielts") =>
    service.roadmap(track).levels.flatMap((l) => l.lessons.map((x) => x.id));

  it("filters by tracks for each tab and defaults a missing field to grammar and cefr", () => {
    const service = build([
      { id: "a1-01-default", level: "A1", order: 1 },
      { id: "a1-02-grammar", level: "A1", order: 2, tracks: ["grammar"] },
      { id: "a2-01-cefr", level: "A2", order: 1, tracks: ["cefr"] },
      { id: "b1-01-ielts", level: "B1", order: 1, tracks: ["ielts"] },
    ]);
    expect(ids(service, "grammar")).toEqual(["a1-01-default", "a1-02-grammar"]);
    expect(ids(service, "cefr")).toEqual(["a1-01-default", "a2-01-cefr"]);
    expect(ids(service, "ielts")).toEqual(["b1-01-ielts"]);
  });

  it("returns no levels when no lesson belongs to the track, and omits empty levels", () => {
    const service = build([
      { id: "a1-01-x", level: "A1", order: 1 },
      { id: "a2-01-y", level: "A2", order: 1, tracks: ["cefr"] },
    ]);
    expect(service.roadmap("ielts")).toEqual({ track: "ielts", levels: [] });
    expect(service.roadmap("grammar").levels.map((l) => l.level)).toEqual(["A1"]);
  });

  it("sorts lessons by order within a level", () => {
    const service = build([
      { id: "a1-03-c", level: "A1", order: 3 },
      { id: "a1-01-a", level: "A1", order: 1 },
      { id: "a1-02-b", level: "A1", order: 2 },
    ]);
    expect(ids(service, "grammar")).toEqual(["a1-01-a", "a1-02-b", "a1-03-c"]);
  });
});

describe("LessonsService with a database holding an old lesson", () => {
  it("DB containing an old lesson without difficulty still serves it", async () => {
    const dir = mkdtempSync(join(tmpdir(), "lessons-empty-"));
    try {
      const rest = { ...lesson({ id: "a1-01-old", level: "A1", order: 1 }), exercises: undefined };
      const legacyExercise = { type: "fill", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }] };
      const old = { ...rest, exercises: [legacyExercise, legacyExercise, legacyExercise] };
      const store = new MemoryCmsStore();
      await store.insertLesson({ id: old.id, slug: old.slug, level: old.level, order: old.order, tracks: ["grammar", "cefr"] });
      const version = await store.insertVersion({ lessonId: old.id, status: "draft", content: old, authorId: null });
      await store.publishVersion(old.id, version.number, version.rowVersion, new Date());

      const service = new LessonsService({ lessonsDir: dir } as AppConfig, store);
      await service.onModuleInit();
      service.onModuleDestroy();

      expect(service.exists(old.id)).toBe(true);
      expect(service.findBySlug(old.slug)?.exercises.map((e) => e.difficulty)).toEqual(["easy", "medium", "hard"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const legacyEx = { type: "fill", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }] };
  const serve = async (exercises: unknown[]) => {
    const dir = mkdtempSync(join(tmpdir(), "lessons-empty-"));
    const old = { ...lesson({ id: "a1-01-old", level: "A1", order: 1 }), exercises };
    const store = new MemoryCmsStore();
    await store.insertLesson({ id: old.id, slug: old.slug, level: old.level, order: old.order, tracks: ["grammar", "cefr"] });
    const version = await store.insertVersion({ lessonId: old.id, status: "draft", content: old, authorId: null });
    await store.publishVersion(old.id, version.number, version.rowVersion, new Date());
    const service = new LessonsService({ lessonsDir: dir } as AppConfig, store);
    await service.onModuleInit();
    service.onModuleDestroy();
    rmSync(dir, { recursive: true, force: true });
    return { service, old };
  };

  it("keeps an author-assigned difficulty and fills only the missing ones", async () => {
    const { service, old } = await serve([legacyEx, { ...legacyEx, difficulty: "hard" }, legacyEx]);
    expect(service.findBySlug(old.slug)?.exercises.map((e) => e.difficulty)).toEqual(["easy", "hard", "hard"]);
  });

  it("logs the legacy warning once per lesson across refreshes", async () => {
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
    try {
      const { service } = await serve([legacyEx, legacyEx, legacyEx]);
      await service.refresh();
      await service.refresh();
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });
});

describe("LessonsService keeping up with the database", () => {
  const REFRESH_MS = 30_000;
  const ID = "a1-01-live";
  let dir: string;
  let store: MemoryCmsStore;
  let service: LessonsService;

  const publish = async (title: string): Promise<void> => {
    const content = { ...lesson({ id: ID, level: "A1", order: 1 }), title };
    const version = await store.insertVersion({ lessonId: ID, status: "draft", content, authorId: null });
    await store.publishVersion(ID, version.number, version.rowVersion, new Date());
  };
  const titleNow = () => service.findById(ID)?.title;
  const tick = (times = 1) => vi.advanceTimersByTimeAsync(REFRESH_MS * times);

  beforeEach(async () => {
    vi.useFakeTimers();
    dir = mkdtempSync(join(tmpdir(), "lessons-live-"));
    store = new MemoryCmsStore();
    await store.insertLesson({ id: ID, slug: ID, level: "A1", order: 1, tracks: ["grammar"] });
    await publish("First");
    service = new LessonsService({ lessonsDir: dir } as AppConfig, store);
    await service.onModuleInit();
  });
  afterEach(() => {
    service.onModuleDestroy();
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  });

  it("asks the database nothing while nobody uses the lessons", async () => {
    const revision = vi.spyOn(store, "publishedRevision");
    const load = vi.spyOn(store, "listPublished");
    await tick(20);
    expect(revision).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it("only asks for the revision while nothing new has been published", async () => {
    const revision = vi.spyOn(store, "publishedRevision");
    const load = vi.spyOn(store, "listPublished");
    service.roadmap("grammar");
    await tick();
    expect(revision).toHaveBeenCalledTimes(1);
    expect(load).not.toHaveBeenCalled();
    await tick(5);
    expect(revision).toHaveBeenCalledTimes(1);
  });

  it("picks up a publish made elsewhere once the lessons are used again", async () => {
    await publish("Second");
    await tick(3);
    expect(titleNow()).toBe("First");
    await tick();
    expect(titleNow()).toBe("Second");
  });

  it("drops an archived lesson", async () => {
    await store.setArchived(ID, true);
    service.findBySlug(ID);
    await tick();
    expect(service.exists(ID)).toBe(false);
  });

  it("loads again after a failed load", async () => {
    vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
    await publish("Second");
    vi.spyOn(store, "listPublished").mockRejectedValueOnce(new Error("down"));
    titleNow();
    await tick();
    expect(titleNow()).toBe("First");
    await tick();
    expect(titleNow()).toBe("Second");
    vi.restoreAllMocks();
  });
});

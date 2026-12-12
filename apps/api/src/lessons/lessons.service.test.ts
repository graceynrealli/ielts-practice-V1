import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AppConfig } from "../config";
import { LessonsService } from "./lessons.service";

type Fixture = { id: string; level: string; order: number; tracks?: string[] };

const lesson = ({ id, level, order, tracks }: Fixture) => ({
  id, slug: id, title: id, level, order, version: 1,
  ...(tracks ? { tracks } : {}),
  sections: [{ type: "text", body: "x" }],
  exercises: [{ type: "fill", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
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

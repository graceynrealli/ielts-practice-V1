import { describe, expect, it } from "vitest";
import type { ProgressEntry, Roadmap } from "./api";
import { continueItems } from "./continue";
import type { CourseDeck, CourseProgress } from "./course";

const lesson = (id: string, order: number) => ({ id, slug: id, title: id, order });
const road = (track: Roadmap["track"], ids: string[]): Roadmap => ({
  track,
  levels: [{ level: "A1", lessons: ids.map((id, i) => lesson(id, i + 1)) }],
});
const grammar = road("grammar", ["g1", "g2", "shared"]);
const cefr = road("cefr", ["shared", "c2"]);
const ielts = road("ielts", ["i1", "i2"]);
const roadmaps = [grammar, cefr, ielts];

const deck: CourseDeck = {
  id: "a1", level: "A1", title: "Từ vựng A1", order: 1, lessonCount: 3, cardCount: 12,
  lessons: [1, 2, 3].map((n) => ({ id: `a1-${n}`, order: n, title: `Chủ đề ${n}`, cardCount: 4 })),
};

const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T00:00:00.000Z`;
const p = (lessonId: string, day: number, status: ProgressEntry["status"] = "in_progress"): ProgressEntry => ({
  lessonId, status, score: null, updatedAt: at(day),
});
const v = (lessonId: string, day: number, cardsDone = true): CourseProgress => ({
  lessonId, cardsDone, passed: cardsDone ? [] : ["easy"], updatedAt: at(day),
});

const run = (progress: ProgressEntry[], course: CourseProgress[] = []) =>
  continueItems({ roadmaps, progress, decks: [deck], course });
const keys = (items: ReturnType<typeof run>) => items.map((i) => (i.kind === "path" ? i.track : i.deck.id));

describe("continueItems", () => {
  it("offers the first grammar lesson when nothing has been studied", () => {
    expect(run([])).toMatchObject([{ kind: "path", track: "grammar", started: false, lesson: { id: "g1" } }]);
  });

  it("shows the lesson path and the vocabulary course, the latest first", () => {
    const items = run([p("g1", 1)], [v("a1-1", 2)]);
    expect(keys(items)).toEqual(["a1", "grammar"]);
    expect(items[0]).toMatchObject({ kind: "vocab", lesson: { id: "a1-2", order: 2 }, done: 1, total: 3 });
    expect(keys(run([p("g1", 3)], [v("a1-1", 2)]))).toEqual(["grammar", "a1"]);
  });

  it("keeps the two latest only", () => {
    expect(keys(run([p("g1", 1), p("i1", 3)], [v("a1-1", 2)]))).toEqual(["ielts", "a1"]);
  });

  it("shows a lesson shared by two tracks once", () => {
    expect(keys(run([p("shared", 1)]))).toEqual(["grammar"]);
  });

  it("keeps both tracks when each has its own studied lessons", () => {
    expect(keys(run([p("g1", 1), p("c2", 2)]))).toEqual(["cefr", "grammar"]);
  });

  it("does not offer the same next lesson twice when two tracks only partly overlap", () => {
    const two = [road("grammar", ["s1", "s2"]), road("cefr", ["s1", "s2", "c3"])];
    const items = continueItems({ roadmaps: two, progress: [p("c3", 1, "completed"), p("s1", 2, "completed")], decks: [], course: [] });
    // Both tracks have s2 as their next lesson.
    const next = items.map((i) => (i.kind === "path" ? i.lesson.id : ""));
    expect(new Set(next).size).toBe(next.length);
  });

  it("points at the next lesson of a path after one is completed", () => {
    expect(run([p("g1", 1, "completed")])).toMatchObject([{ track: "grammar", started: true, lesson: { id: "g2" } }]);
  });

  it("goes to the vocabulary lesson whose cards are not done yet, also after a quiz only", () => {
    expect(run([], [v("a1-1", 1, false)])).toMatchObject([{ kind: "vocab", lesson: { id: "a1-1" }, done: 0 }]);
  });

  it("leaves a finished deck and a finished track out", () => {
    const all = [v("a1-1", 1), v("a1-2", 2), v("a1-3", 3)];
    const items = run([p("i1", 1, "completed"), p("i2", 2, "completed")], all);
    expect(items).toMatchObject([{ kind: "path", track: "grammar", started: false }]);
  });

  it("is empty when every path and deck is finished", () => {
    const progress = ["g1", "g2", "shared", "c2", "i1", "i2"].map((id) => p(id, 1, "completed"));
    expect(run(progress, [v("a1-1", 1), v("a1-2", 2), v("a1-3", 3)])).toEqual([]);
  });

  it("counts progress without a time as the oldest", () => {
    const old = { lessonId: "a1-1", cardsDone: true, passed: [] };
    expect(keys(run([p("g1", 1)], [old]))).toEqual(["grammar", "a1"]);
  });
});

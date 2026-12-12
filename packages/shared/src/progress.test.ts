import { describe, expect, it } from "vitest";
import type { ProgressEntry, Roadmap } from "./api";
import { computeStreak, levelProgress, nextLesson } from "./progress";

const lesson = (id: string, order: number) => ({ id, slug: id, title: id, order });
const roadmap: Roadmap = {
  track: "grammar",
  levels: [
    { level: "A1", lessons: [lesson("a2", 2), lesson("a1", 1)] },
    { level: "A2", lessons: [lesson("b1", 1)] },
    { level: "B1", lessons: [] },
  ],
};
const p = (lessonId: string, status: ProgressEntry["status"], updatedAt = "2026-01-01T00:00:00Z"): ProgressEntry => ({
  lessonId,
  status,
  score: status === "completed" ? 80 : null,
  updatedAt,
});

describe("nextLesson", () => {
  it("starts with the first lesson by order when nothing is learned", () => {
    const r = nextLesson(roadmap, []);
    expect(r).toMatchObject({ kind: "start", level: "A1", lesson: { id: "a1" } });
  });
  it("prefers the most recently updated in_progress lesson", () => {
    const r = nextLesson(roadmap, [
      p("a1", "in_progress", "2026-01-01T00:00:00Z"),
      p("b1", "in_progress", "2026-02-01T00:00:00Z"),
    ]);
    expect(r).toMatchObject({ kind: "continue", lesson: { id: "b1" }, level: "A2" });
  });
  it("skips completed lessons and moves to the next level", () => {
    const r = nextLesson(roadmap, [p("a1", "completed"), p("a2", "completed")]);
    expect(r).toMatchObject({ kind: "start", lesson: { id: "b1" } });
  });
  it("returns done when everything is completed", () => {
    expect(nextLesson(roadmap, [p("a1", "completed"), p("a2", "completed"), p("b1", "completed")])).toEqual({
      kind: "done",
    });
  });
  it("returns done for an empty roadmap and ignores progress for unknown lessons", () => {
    expect(nextLesson({ track: "grammar", levels: [] }, [p("x", "in_progress")])).toEqual({ kind: "done" });
    expect(nextLesson(roadmap, [p("zzz", "in_progress")])).toMatchObject({ kind: "start" });
  });
});

describe("levelProgress", () => {
  it("counts completed over total per level, empty level has total 0", () => {
    expect(levelProgress(roadmap, [p("a1", "completed"), p("a2", "in_progress"), p("zzz", "completed")])).toEqual([
      { level: "A1", completed: 1, total: 2 },
      { level: "A2", completed: 0, total: 1 },
      { level: "B1", completed: 0, total: 0 },
    ]);
  });
  it("handles an empty roadmap", () => {
    expect(levelProgress({ track: "grammar", levels: [] }, [])).toEqual([]);
  });
});

describe("computeStreak", () => {
  const now = new Date("2026-03-10T05:00:00Z"); // 12:00 on 10 Mar in Vietnam
  it("is zero with no attempts", () => {
    expect(computeStreak([], now, 420)).toEqual({ currentStreakDays: 0, longestStreakDays: 0 });
  });
  it("counts consecutive days including today", () => {
    const d = ["2026-03-10T01:00:00Z", "2026-03-09T01:00:00Z", "2026-03-08T01:00:00Z"];
    expect(computeStreak(d, now, 420)).toEqual({ currentStreakDays: 3, longestStreakDays: 3 });
  });
  it("keeps the streak when today has no attempt but yesterday does", () => {
    const d = ["2026-03-09T01:00:00Z", "2026-03-08T01:00:00Z"];
    expect(computeStreak(d, now, 420).currentStreakDays).toBe(2);
  });
  it("resets current streak when the last attempt was before yesterday, keeps longest", () => {
    const d = ["2026-03-07T01:00:00Z", "2026-03-06T01:00:00Z", "2026-03-05T01:00:00Z"];
    expect(computeStreak(d, now, 420)).toEqual({ currentStreakDays: 0, longestStreakDays: 3 });
  });
  it("breaks the streak on a gap and tracks longest separately", () => {
    const d = ["2026-03-10T01:00:00Z", "2026-03-08T01:00:00Z", "2026-03-07T01:00:00Z", "2026-03-06T01:00:00Z"];
    expect(computeStreak(d, now, 420)).toEqual({ currentStreakDays: 1, longestStreakDays: 3 });
  });
  it("counts several attempts on one day once", () => {
    const d = ["2026-03-10T01:00:00Z", "2026-03-10T02:00:00Z", "2026-03-10T03:00:00Z"];
    expect(computeStreak(d, now, 420)).toEqual({ currentStreakDays: 1, longestStreakDays: 1 });
  });
  it("treats 23:59 and 00:01 Vietnam time as two different days (AC12)", () => {
    // 23:59 VN on 8 Mar = 16:59Z 8 Mar; 00:01 VN on 9 Mar = 17:01Z 8 Mar
    const d = ["2026-03-08T16:59:00Z", "2026-03-08T17:01:00Z"];
    const at = new Date("2026-03-08T17:30:00Z"); // 00:30 VN on 9 Mar
    expect(computeStreak(d, at, 420)).toEqual({ currentStreakDays: 2, longestStreakDays: 2 });
    // Same instants in UTC are the same day
    expect(computeStreak(d, at, 0)).toEqual({ currentStreakDays: 1, longestStreakDays: 1 });
  });
  it("uses now in the learner's timezone to decide today", () => {
    // 18:00Z on 9 Mar is already 10 Mar in Vietnam; attempt on 8 Mar VN is then 2 days old: streak lost
    const at = new Date("2026-03-09T18:00:00Z");
    expect(computeStreak(["2026-03-08T05:00:00Z"], at, 420).currentStreakDays).toBe(0);
    expect(computeStreak(["2026-03-08T05:00:00Z"], at, 0).currentStreakDays).toBe(1);
  });
  it("ignores invalid and future dates, accepts Date objects", () => {
    expect(computeStreak(["nope", "2027-01-01T00:00:00Z", new Date("2026-03-10T01:00:00Z")], now, 420)).toEqual({
      currentStreakDays: 1,
      longestStreakDays: 1,
    });
  });
});

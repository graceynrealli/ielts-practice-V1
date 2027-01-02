import { describe, expect, it } from "vitest";
import { buildOverview, rangeStartInstant, type LessonLookup } from "./compute-overview";
import type { StatsData } from "./stats-store";

const NOW = new Date("2027-01-02T05:00:00Z"); // 12:00 in Vietnam, Saturday
const at = (iso: string): Date => new Date(iso);
const lookup: LessonLookup = (id) => (id === "l1" ? { title: "Bài 1", exerciseTypes: ["choice", "fill"] } : id === "l2" ? { title: "Bài 2", exerciseTypes: ["choice"] } : undefined);
const emptyContent = { lessons: { published: 0, draft: 0, inReview: 0 }, vocab: { published: 0, draft: 0 }, coverage: [] };
const data = (over: Partial<StatsData>): StatsData => ({ learners: [{ userId: "a", name: "An", isAdmin: true }, { userId: "b", name: "Bình", isAdmin: false }], activity: [], xpEvents: [], attempts: [], publishedAt: [], content: emptyContent, ...over });
const wrongAt = (date: string, lessonId = "l1", userId = "a", mode: string | null = null) => ({
  userId, lessonId, mode, createdAt: at(date), answers: { "0:0": { value: 1, correct: false }, "1:0": { value: "x", correct: true } },
});

describe("buildOverview", () => {
  it("returns zeros and empty lists without data (AC6)", () => {
    const o = buildOverview({ range: "7d" }, data({}), lookup, NOW);
    expect(o.learning).toMatchObject({ attempts: 0, lessonsPassed: 0, xp: 0, activeDays: 0, currentStreak: 0 });
    expect(o.learning.daily).toHaveLength(7);
    expect(o.weak.lessons).toEqual([]);
    expect(o.weak.exerciseTypes).toEqual([]);
  });

  it("counts days, streak, passes and XP inside the range, in Vietnam time (AC2)", () => {
    const activity = [
      { userId: "a", lessonId: "l1", at: at("2027-01-01T20:00:00Z"), firstPass: true, difficulty: "easy" }, // Jan 2, 03:00 VN
      { userId: "a", lessonId: "l1", at: at("2027-01-01T05:00:00Z"), firstPass: false, difficulty: "easy" }, // Jan 1
      { userId: "a", lessonId: "l2", at: at("2026-12-20T05:00:00Z"), firstPass: true, difficulty: "hard" }, // outside 7d
    ];
    const xpEvents = [{ userId: "a", at: at("2027-01-01T20:00:00Z"), xp: 10 }, { userId: "a", at: at("2026-12-20T05:00:00Z"), xp: 30 }];
    const week = buildOverview({ range: "7d" }, data({ activity, xpEvents }), lookup, NOW);
    expect(week.learning).toMatchObject({ attempts: 2, lessonsPassed: 1, xp: 10, activeDays: 2, currentStreak: 2 });
    expect(week.learning.byLevel).toEqual([{ difficulty: "easy", passed: 1 }, { difficulty: "medium", passed: 0 }, { difficulty: "hard", passed: 0 }]);
    expect(week.learning.daily.at(-1)).toEqual({ day: "2027-01-02", attempts: 1 });
    const all = buildOverview({ range: "all" }, data({ activity, xpEvents }), lookup, NOW);
    expect(all.learning).toMatchObject({ attempts: 3, lessonsPassed: 2, xp: 40 });
    expect(all.learners.find((l) => l.userId === "a")).toMatchObject({ xp: 40, lessonsPassed: 2, currentStreak: 2 });
  });

  it("limits every number to one learner when userId is given (AC10)", () => {
    const activity = [
      { userId: "a", lessonId: "l1", at: at("2027-01-02T01:00:00Z"), firstPass: true, difficulty: "easy" },
      { userId: "b", lessonId: "l1", at: at("2027-01-02T01:00:00Z"), firstPass: true, difficulty: "easy" },
    ];
    const o = buildOverview({ range: "7d", userId: "b" }, data({ activity, xpEvents: [{ userId: "a", at: at("2027-01-02T01:00:00Z"), xp: 5 }] }), lookup, NOW);
    expect(o.learning).toMatchObject({ attempts: 1, xp: 0 });
    expect(o.learners).toHaveLength(2);
  });

  it("ranks weak lessons only from 3 attempts, skips retry, null answers and attempts before the publish (AC3-AC5)", () => {
    const attempts = [
      wrongAt("2027-01-02T01:00:00Z"), wrongAt("2027-01-02T02:00:00Z"), wrongAt("2027-01-02T03:00:00Z"), wrongAt("2027-01-02T04:00:00Z", "l1", "a", "retry"),
      wrongAt("2027-01-02T01:00:00Z", "l2"), wrongAt("2027-01-02T02:00:00Z", "l2"),
      { userId: "a", lessonId: "l2", mode: null, createdAt: at("2027-01-02T03:00:00Z"), answers: { "0:0": { value: "t", correct: null } } },
      wrongAt("2026-12-31T01:00:00Z", "l2"),
    ];
    const o = buildOverview({ range: "7d" }, data({ attempts, publishedAt: [{ lessonId: "l2", publishedAt: at("2027-01-01T00:00:00Z") }] }), lookup, NOW);
    expect(o.weak.lessons).toEqual([{ lessonId: "l1", title: "Bài 1", attempts: 3, wrongRate: 0.5 }]);
    expect(o.weak.exerciseTypes[0]).toMatchObject({ type: "choice", wrong: 5 });
    expect(o.weak.exerciseTypes.find((t) => t.type === "fill")).toBeUndefined();
  });

  it("ignores answers whose exercise no longer exists", () => {
    const attempts = [1, 2, 3].map((n) => ({ userId: "a", lessonId: "l2", mode: null, createdAt: at(`2027-01-02T0${n}:00:00Z`), answers: { "5:0": { value: 0, correct: false } } }));
    expect(buildOverview({ range: "7d" }, data({ attempts }), lookup, NOW).weak.lessons).toEqual([]);
  });
});

describe("rangeStartInstant", () => {
  it("starts at midnight Vietnam time six days back for 7 days, and is null for all", () => {
    expect(rangeStartInstant("7d", NOW)?.toISOString()).toBe("2026-12-26T17:00:00.000Z");
    expect(rangeStartInstant("all", NOW)).toBeNull();
  });
});

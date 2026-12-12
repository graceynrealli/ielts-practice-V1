import { describe, expect, it } from "vitest";
import { parseStats } from "./session";

const base = { currentStreakDays: 1, longestStreakDays: 2, completedLessons: 3, attemptsCount: 4 };

describe("parseStats", () => {
  it("keeps XP unknown when an older API sends no totalXp", () => {
    expect(parseStats(base)).toMatchObject({ totalXp: null, xpByDifficulty: null, attemptsCount: 4 });
  });
  it("keeps a real 0 and the per-level XP", () => {
    const xpByDifficulty = { easy: 0, medium: 0, hard: 0 };
    expect(parseStats({ ...base, totalXp: 0, xpByDifficulty })).toMatchObject({ totalXp: 0, xpByDifficulty });
  });
});

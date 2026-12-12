import { describe, expect, it } from "vitest";
import { attemptCreateSchema, attemptCreatedSchema, progressEntrySchema, progressUpdateSchema } from "./api";

describe("attemptCreateSchema", () => {
  const base = { lessonId: "l1", answers: {}, score: 100 };
  it("accepts an old client body without difficulty", () => {
    expect(attemptCreateSchema.safeParse(base).success).toBe(true);
  });
  it("accepts difficulty, mode and passed", () => {
    expect(attemptCreateSchema.safeParse({ ...base, difficulty: "hard", mode: "retry", passed: false }).success).toBe(true);
  });
  it("rejects unknown difficulty or mode", () => {
    expect(attemptCreateSchema.safeParse({ ...base, difficulty: "expert" }).success).toBe(false);
    expect(attemptCreateSchema.safeParse({ ...base, mode: "other" }).success).toBe(false);
  });
});

describe("progressUpdateSchema", () => {
  it("accepts difficulty and up to three level results", () => {
    const levels = [
      { difficulty: "easy", status: "passed", score: 100 },
      { difficulty: "medium", status: "attempted" },
      { difficulty: "hard", status: "attempted", score: 10 },
    ];
    expect(progressUpdateSchema.safeParse({ status: "completed", difficulty: "easy", levels }).success).toBe(true);
    expect(progressUpdateSchema.safeParse({ status: "completed", levels: [...levels, levels[0]] }).success).toBe(false);
    expect(progressUpdateSchema.safeParse({ status: "completed", levels: [{ difficulty: "easy", status: "done" }] }).success).toBe(false);
  });
  it("still accepts the old shape", () => {
    expect(progressUpdateSchema.safeParse({ status: "in_progress" }).success).toBe(true);
  });
});

describe("response defaults", () => {
  it("progress entry from an old API gets null/[]", () => {
    const parsed = progressEntrySchema.parse({ lessonId: "l", status: "completed", score: null, updatedAt: "x" });
    expect(parsed).toMatchObject({ highestDifficulty: null, levels: [] });
  });
  it("attempt receipt defaults to no XP", () => {
    expect(attemptCreatedSchema.parse({ id: "a" })).toEqual({ id: "a", xpAwarded: 0, firstPass: false });
  });
});

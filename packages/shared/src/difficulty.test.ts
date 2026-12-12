import { describe, expect, it } from "vitest";
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  assignDifficultyByRule,
  difficultySchema,
  difficultySplit,
  difficultySummary,
  exercisesForDifficulty,
  highestOf,
  levelStatusOf,
  type Difficulty,
} from "./difficulty";
import { lessonSchema, type Exercise } from "./lesson";

const mk = (n: number): { title: string }[] => Array.from({ length: n }, (_, i) => ({ title: `L${i + 1}` }));

const ex = (difficulty: Difficulty, items = 1, type: "choice" | "open" = "choice"): Exercise =>
  type === "open"
    ? { type, difficulty, title: "o", instruction: "i", items: Array.from({ length: items }, () => ({ prompt: "p", rubric: "r" })) }
    : {
        type,
        difficulty,
        title: "c",
        instruction: "i",
        items: Array.from({ length: items }, () => ({ prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" })),
      };

describe("difficultySchema", () => {
  it("accepts the three levels in ascending order and rejects others", () => {
    expect(DIFFICULTIES).toEqual(["easy", "medium", "hard"]);
    expect(difficultySchema.safeParse("medium").success).toBe(true);
    expect(difficultySchema.safeParse("expert").success).toBe(false);
    expect(difficultySchema.safeParse(undefined).success).toBe(false);
    expect(DIFFICULTY_LABEL).toEqual({ easy: "Dễ", medium: "Vừa", hard: "Khó" });
  });
});

describe("D1: assignDifficultyByRule", () => {
  // n -> [easy, medium, hard]
  const expected: Record<number, [number, number, number]> = {
    0: [0, 0, 0],
    1: [0, 1, 0],
    2: [1, 1, 0],
    3: [1, 1, 1],
    4: [1, 2, 1],
    5: [2, 2, 1],
    6: [2, 2, 2],
    7: [2, 3, 2],
    8: [3, 3, 2],
    9: [3, 3, 3],
  };
  it.each(Object.entries(expected).map(([n, c]) => [Number(n), c] as const))("n = %i splits as %j", (n, counts) => {
    const out = assignDifficultyByRule(mk(n));
    const tally = (d: Difficulty) => out.filter((e) => e.difficulty === d).length;
    expect([tally("easy"), tally("medium"), tally("hard")]).toEqual(counts);
    expect(difficultySplit(n)).toEqual({ easy: counts[0], medium: counts[1], hard: counts[2] });
  });

  it("keeps order and content, difficulty is non-decreasing in position", () => {
    for (let n = 1; n <= 9; n++) {
      const input = mk(n);
      const out = assignDifficultyByRule(input);
      expect(out.map((e) => e.title)).toEqual(input.map((e) => e.title));
      const ranks = out.map((e) => DIFFICULTIES.indexOf(e.difficulty));
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it("does not mutate the input, keeps other keys, and replaces an existing difficulty", () => {
    const input = [{ title: "a", extra: 1, difficulty: "hard" }, { title: "b" }, { title: "c" }];
    const copy = JSON.parse(JSON.stringify(input)) as unknown;
    const out = assignDifficultyByRule(input);
    expect(input).toEqual(copy);
    expect(out).toEqual([
      { title: "a", extra: 1, difficulty: "easy" },
      { title: "b", difficulty: "medium" },
      { title: "c", difficulty: "hard" },
    ]);
  });

  it("gives every lesson of 3 or more levels all three difficulties", () => {
    for (let n = 3; n <= 12; n++) {
      expect(new Set(assignDifficultyByRule(mk(n)).map((e) => e.difficulty)).size).toBe(3);
    }
  });
});

describe("exercisesForDifficulty", () => {
  const lesson = { exercises: [ex("easy"), ex("hard"), ex("easy"), ex("medium"), ex("hard")] };
  it("returns the exercises of one difficulty in lesson order with original indexes", () => {
    const easy = exercisesForDifficulty(lesson, "easy");
    expect(easy.indexMap).toEqual([0, 2]);
    expect(easy.exercises).toEqual([lesson.exercises[0], lesson.exercises[2]]);
    expect(exercisesForDifficulty(lesson, "hard").indexMap).toEqual([1, 4]);
    expect(exercisesForDifficulty(lesson, "medium").indexMap).toEqual([3]);
  });
  it("returns empty lists for a difficulty with no exercise", () => {
    expect(exercisesForDifficulty({ exercises: [ex("easy")] }, "hard")).toEqual({ exercises: [], indexMap: [] });
  });
});

describe("difficultySummary", () => {
  it("counts exercises and questions (open included), in Dễ-Vừa-Khó order, hiding empty ones", () => {
    const lesson = { exercises: [ex("hard", 2), ex("easy", 3), ex("easy", 1, "open"), ex("hard", 4, "open")] };
    expect(difficultySummary(lesson)).toEqual([
      { difficulty: "easy", levels: 2, questions: 4 },
      { difficulty: "hard", levels: 2, questions: 6 },
    ]);
  });
  it("is empty when there are no exercises", () => {
    expect(difficultySummary({ exercises: [] })).toEqual([]);
  });
});

describe("highestOf", () => {
  it("returns the higher level and never lowers", () => {
    expect(highestOf("easy", "hard")).toBe("hard");
    expect(highestOf("hard", "easy")).toBe("hard");
    expect(highestOf("medium", "medium")).toBe("medium");
  });
  it("handles missing values", () => {
    expect(highestOf(null, "easy")).toBe("easy");
    expect(highestOf("medium", undefined)).toBe("medium");
    expect(highestOf(null, null)).toBeNull();
    expect(highestOf(undefined, undefined)).toBeNull();
  });
});

describe("levelStatusOf (AC4)", () => {
  const levels = [
    { difficulty: "easy", status: "passed" },
    { difficulty: "medium", status: "attempted" },
  ] as const;
  it("maps level states to card status", () => {
    expect(levelStatusOf(levels, "easy")).toBe("passed");
    expect(levelStatusOf(levels, "medium")).toBe("attempted");
    expect(levelStatusOf(levels, "hard")).toBe("not_started");
  });
  it("treats missing lists as not started", () => {
    expect(levelStatusOf(undefined, "easy")).toBe("not_started");
    expect(levelStatusOf(null, "easy")).toBe("not_started");
    expect(levelStatusOf([], "easy")).toBe("not_started");
  });
});

describe("lessonSchema difficulty", () => {
  const base = (difficulty: unknown) => ({
    id: "a1-00-x", slug: "x", title: "x", level: "A1", order: 1, version: 1,
    sections: [{ type: "text", body: "x" }],
    exercises: [{ type: "fill", ...(difficulty === undefined ? {} : { difficulty }), title: "t", instruction: "i",
      items: [{ prompt: "p", answers: ["a"], explanation: "e" }] }],
  });
  it("requires a valid difficulty on every exercise (AC20)", () => {
    expect(lessonSchema.safeParse(base("easy")).success).toBe(true);
    const missing = lessonSchema.safeParse(base(undefined));
    expect(missing.success).toBe(false);
    if (!missing.success) expect(missing.error.issues[0]?.path).toEqual(["exercises", 0, "difficulty"]);
    expect(lessonSchema.safeParse(base("expert")).success).toBe(false);
    expect(lessonSchema.safeParse(base(null)).success).toBe(false);
  });
});

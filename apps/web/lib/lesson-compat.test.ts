import { describe, expect, it } from "vitest";
import { withDifficulty } from "./lesson-compat";

const ex = (title: string, difficulty?: string) => ({ type: "choice", title, instruction: "i", items: [], ...(difficulty ? { difficulty } : {}) });

describe("withDifficulty", () => {
  it("fills D1 difficulty when the API sends none, keeping order and content", () => {
    const raw = { id: "x", exercises: [ex("a"), ex("b"), ex("c"), ex("d"), ex("e")] };
    const out = withDifficulty(raw) as { exercises: { title: string; difficulty: string }[] };
    expect(out.exercises.map((e) => e.difficulty)).toEqual(["easy", "easy", "medium", "medium", "hard"]);
    expect(out.exercises.map((e) => e.title)).toEqual(["a", "b", "c", "d", "e"]);
    expect(raw.exercises[0]).not.toHaveProperty("difficulty");
  });

  it("leaves a complete lesson untouched", () => {
    const raw = { exercises: [ex("a", "hard"), ex("b", "easy")] };
    expect(withDifficulty(raw)).toBe(raw);
  });

  it("treats an invalid value as missing and ignores non-lessons", () => {
    const out = withDifficulty({ exercises: [ex("a", "extreme")] }) as { exercises: { difficulty: string }[] };
    expect(out.exercises[0]?.difficulty).toBe("medium"); // D1 with one level: the remainder goes to Vừa
    expect(withDifficulty(null)).toBeNull();
    expect(withDifficulty({ id: 1 })).toEqual({ id: 1 });
  });
});

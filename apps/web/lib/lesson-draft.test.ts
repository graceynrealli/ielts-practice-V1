import { describe, expect, it } from "vitest";
import {
  blankExercise, blankLesson, changeExerciseType, draftIssues, EXERCISE_TYPES, issuesUnder, move, removeAt, replaceAt, without,
} from "./lesson-draft";

describe("lesson draft helpers", () => {
  it("edits lists without changing the original", () => {
    const list = ["a", "b", "c"];
    expect(replaceAt(list, 1, "x")).toEqual(["a", "x", "c"]);
    expect(removeAt(list, 0)).toEqual(["b", "c"]);
    expect(move(list, 2, -1)).toEqual(["a", "c", "b"]);
    expect(move(list, 0, -1)).toEqual(["a", "b", "c"]);
    expect(list).toEqual(["a", "b", "c"]);
  });

  it("without drops one key and keeps the rest", () => {
    expect(without({ a: 1, b: 2 }, "a")).toEqual({ b: 2 });
  });

  it("a blank exercise exists for every type and keeps its type", () => {
    for (const { type } of EXERCISE_TYPES) expect(blankExercise(type).type).toBe(type);
  });

  it("changing the type keeps the title and instruction but resets the items", () => {
    const choice = { ...blankExercise("choice"), title: "T", instruction: "I" };
    const fix = changeExerciseType(choice, "fix");
    expect(fix.type).toBe("fix");
    expect([fix.title, fix.instruction]).toEqual(["T", "I"]);
    expect(Object.keys(fix.items[0] ?? {})).toContain("sentence");
  });

  it("a blank exercise defaults to easy, and changing the type keeps difficulty", () => {
    expect(blankExercise("choice").difficulty).toBe("easy");
    const hard = { ...blankExercise("choice"), difficulty: "hard" as const };
    expect(changeExerciseType(hard, "fix").difficulty).toBe("hard");
  });

  it("a blank lesson is invalid until filled, and issues point at paths", () => {
    const issues = draftIssues(blankLesson());
    expect(issues.length).toBeGreaterThan(0);
    expect(issuesUnder(issues, "exercises.0").length).toBeGreaterThan(0);
    expect(issuesUnder(issues, "exercises.7")).toEqual([]);
  });

  it("a filled lesson has no issues; content rules apply", () => {
    const lesson = {
      ...blankLesson(), id: "a1-01-x", slug: "x", title: "X",
      sections: [{ type: "text" as const, body: "b" }],
      exercises: [{ type: "choice" as const, difficulty: "easy" as const, title: "t", instruction: "i", items: [{ prompt: "p", options: ["a", "a"], answer: 0, explanation: "e" }] }],
    };
    expect(draftIssues(lesson).map((i) => i.path)).toEqual(["exercises.0.items.0.options"]);
    const fixed = { ...lesson, exercises: [{ ...lesson.exercises[0], items: [{ prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" }] }] };
    expect(draftIssues(fixed)).toEqual([]);
  });
});

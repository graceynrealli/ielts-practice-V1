import { describe, expect, it } from "vitest";
import {
  blankExercise, blankLesson, changeExerciseType, difficultyGroups, draftIssues, EXERCISE_TYPES, isPublishBlocked, issuesUnder, move, prefillDifficulty, previewLevels, unconfirmedBlockText, unconfirmedLevels, removeAt, replaceAt, without, publishState } from "./lesson-draft";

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

describe("prefillDifficulty (drafts from before FEAT-014)", () => {
  const ex = (extra: object = {}) => ({ type: "open", title: "t", instruction: "i", items: [{ prompt: "p", rubric: "r" }], ...extra });
  const levels = (c: unknown) => (c as { exercises: { difficulty?: string }[] }).exercises.map((e) => e.difficulty);

  it("fills every missing level by rule D1 and lists them", () => {
    const out = prefillDifficulty({ id: "x", exercises: Array.from({ length: 7 }, () => ex()) });
    expect(levels(out.content)).toEqual(["easy", "easy", "medium", "medium", "medium", "hard", "hard"]);
    expect(out.prefilled).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("keeps a valid difficulty and only fills the rest; replaces an invalid one", () => {
    const out = prefillDifficulty({ exercises: [ex({ difficulty: "hard" }), ex(), ex({ difficulty: "nope" })] });
    expect(levels(out.content)).toEqual(["hard", "medium", "hard"]);
    expect(out.prefilled).toEqual([1, 2]);
  });

  it("returns the same content when nothing is missing, and ignores other shapes", () => {
    const full = { exercises: [ex({ difficulty: "easy" })] };
    expect(prefillDifficulty(full)).toEqual({ content: full, prefilled: [] });
    expect(prefillDifficulty(null)).toEqual({ content: null, prefilled: [] });
    expect(prefillDifficulty({ exercises: "x" }).prefilled).toEqual([]);
  });

  it("does not mutate the input", () => {
    const input = { exercises: [ex()] };
    prefillDifficulty(input);
    expect(input.exercises[0]).not.toHaveProperty("difficulty");
  });
});

describe("publish block and groups", () => {
  it("recognises the publish-blocked errors", () => {
    expect(isPublishBlocked([{ path: "exercises", message: "m" }])).toBe(true);
    expect(isPublishBlocked([{ path: "exercises.2.difficulty", message: "m" }])).toBe(true);
    expect(isPublishBlocked([{ path: "exercises.2.title", message: "m" }])).toBe(false);
  });

  it("groups levels by difficulty and keeps empty groups", () => {
    const a = { ...blankExercise("choice"), difficulty: "hard" as const };
    const b = blankExercise("fill");
    const groups = difficultyGroups([a, b, blankExercise("tap")]);
    expect(groups.map((g) => [g.difficulty, g.levels, g.questions])).toEqual([["easy", [2, 3], 2], ["medium", [], 0], ["hard", [1], 1]]);
  });
});

describe("unconfirmed levels", () => {
  it("lists 1-based numbers of flagged levels within the count", () => {
    expect(unconfirmedLevels([true, false, true, true], 3)).toEqual([1, 3]);
    expect(unconfirmedLevels([], 2)).toEqual([]);
  });

  it("builds a blocking message per action, null when nothing is unconfirmed", () => {
    expect(unconfirmedBlockText([], "publish")).toBeNull();
    expect(unconfirmedBlockText([1, 3], "publish")).toMatch(/Chưa xuất bản được.*cấp 1, 3.*Giữ mức này/);
    expect(unconfirmedBlockText([2], "submit")).toMatch(/Chưa gửi duyệt được.*cấp 2/);
  });

  it("hides preview levels with no questions", () => {
    expect(previewLevels([{ questions: 0 }, { questions: 2 }])).toEqual([{ questions: 2 }]);
  });
});

describe("publishState", () => {
  it("offers publishing only for a saved in-review version", () => {
    expect(publishState("in_review", false)).toEqual({ enabled: true, hint: null });
  });

  it("asks for review first on a draft, or on an in-review version with unsaved edits", () => {
    expect(publishState("draft", false)).toEqual({ enabled: false, hint: "Cần gửi duyệt trước" });
    expect(publishState("in_review", true)).toEqual({ enabled: false, hint: "Lưu rồi gửi duyệt lại trước" });
  });
});

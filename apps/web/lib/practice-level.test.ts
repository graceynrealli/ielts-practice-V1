import { describe, expect, it } from "vitest";
import { cardLabel, levelHref, nextCardIndex, pickerHref, resultPlan } from "./practice-level";

describe("cardLabel", () => {
  it("says level, questions, status and XP", () => {
    expect(cardLabel({ difficulty: "easy", questions: 12, status: "not_started", maxXp: 10 })).toBe(
      "Cấp Dễ. 12 câu. Chưa làm. tối đa cộng 10 điểm XP",
    );
  });
  it("drops XP when passed, zero or unknown", () => {
    expect(cardLabel({ difficulty: "hard", questions: 5, status: "passed", maxXp: 30 })).toBe("Cấp Khó. 5 câu. Đạt");
    expect(cardLabel({ difficulty: "medium", questions: 5, status: "attempted", maxXp: 0 })).toBe("Cấp Vừa. 5 câu. Chưa đạt");
    expect(cardLabel({ difficulty: "medium", questions: 5, status: "attempted", maxXp: null })).toBe("Cấp Vừa. 5 câu. Chưa đạt");
  });
});

describe("nextCardIndex", () => {
  it("moves and wraps with arrows, ignores other keys", () => {
    expect(nextCardIndex("ArrowDown", 0, 3)).toBe(1);
    expect(nextCardIndex("ArrowRight", 2, 3)).toBe(0);
    expect(nextCardIndex("ArrowUp", 0, 3)).toBe(2);
    expect(nextCardIndex("Home", 2, 3)).toBe(0);
    expect(nextCardIndex("End", 0, 3)).toBe(2);
    expect(nextCardIndex("a", 0, 3)).toBeNull();
    expect(nextCardIndex("ArrowDown", 0, 0)).toBeNull();
  });
});

describe("resultPlan (end of a cấp)", () => {
  const all = ["easy", "medium", "hard"] as const;
  const base = { mode: "full", passed: true, wrongCount: 0, hasNext: true, available: all } as const;
  const names = (p: ReturnType<typeof resultPlan>) => p.other.map((b) => (b.action === "level" ? `level:${b.difficulty}` : b.action));

  it("passed easy: harder = medium, then redo; next lesson is the main button", () => {
    const plan = resultPlan({ ...base, difficulty: "easy" });
    expect(names(plan)).toEqual(["level:medium", "restart"]);
    expect(plan.forward).toEqual({ action: "next", primary: true });
    expect(plan.other.some((b) => b.primary)).toBe(false);
  });
  it("passed hard: easier cấp nearest first, no harder, redo", () => {
    expect(names(resultPlan({ ...base, difficulty: "hard" }))).toEqual(["level:medium", "level:easy", "restart"]);
  });
  it("passed medium offers harder and easier", () => {
    expect(names(resultPlan({ ...base, difficulty: "medium" }))).toEqual(["level:hard", "level:easy", "restart"]);
  });
  it("skips cấp that have no questions", () => {
    expect(names(resultPlan({ ...base, difficulty: "easy", available: ["easy", "hard"] }))).toEqual(["level:hard", "restart"]);
  });
  it("last lesson: forward is the roadmap", () => {
    expect(resultPlan({ ...base, difficulty: "easy", hasNext: false }).forward.action).toBe("roadmap");
  });
  it("not passed: retry wrong is the main button, no harder cấp, next lesson is secondary", () => {
    const plan = resultPlan({ ...base, passed: false, wrongCount: 2, difficulty: "medium" });
    expect(names(plan)).toEqual(["retry-wrong", "level:easy", "restart"]);
    expect(plan.other[0]?.primary).toBe(true);
    expect(plan.forward.primary).toBe(false);
  });
  it("not passed with nothing wrong (timed out open item): redo is the main button", () => {
    const plan = resultPlan({ ...base, passed: false, wrongCount: 0, difficulty: "easy" });
    expect(names(plan)).toEqual(["restart"]);
    expect(plan.other[0]?.primary).toBe(true);
  });
  it("retry run that still has wrong items keeps retry-wrong first", () => {
    expect(names(resultPlan({ ...base, mode: "retry", passed: false, wrongCount: 1, difficulty: "easy" }))[0]).toBe("retry-wrong");
  });
  it("admin preview (no cấp): only redo", () => {
    expect(names(resultPlan({ ...base, difficulty: undefined }))).toEqual(["restart"]);
  });
});

describe("hrefs", () => {
  it("builds the picker and level routes", () => {
    expect(pickerHref("so-huu")).toBe("/lessons/so-huu/practice");
    expect(levelHref("so-huu", "medium")).toBe("/lessons/so-huu/practice/medium");
  });
});

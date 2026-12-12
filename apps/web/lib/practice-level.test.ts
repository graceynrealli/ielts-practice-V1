import { describe, expect, it } from "vitest";
import { cardLabel, levelHref, nextCardIndex, pickerHref, resultButtons } from "./practice-level";

describe("cardLabel", () => {
  it("says level, questions, status and XP", () => {
    expect(cardLabel({ difficulty: "easy", questions: 12, status: "not_started", maxXp: 10 })).toBe(
      "Mức Dễ. 12 câu. Chưa làm. tối đa cộng 10 điểm XP",
    );
  });
  it("drops XP when passed, zero or unknown", () => {
    expect(cardLabel({ difficulty: "hard", questions: 5, status: "passed", maxXp: 30 })).toBe("Mức Khó. 5 câu. Đạt");
    expect(cardLabel({ difficulty: "medium", questions: 5, status: "attempted", maxXp: 0 })).toBe("Mức Vừa. 5 câu. Chưa đạt");
    expect(cardLabel({ difficulty: "medium", questions: 5, status: "attempted", maxXp: null })).toBe("Mức Vừa. 5 câu. Chưa đạt");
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

describe("resultButtons (AC10)", () => {
  it("failed full run: redo level first, retry wrong, pick another", () => {
    expect(resultButtons({ mode: "full", passed: false, wrongCount: 2, hasNext: true })).toEqual([
      { action: "restart", primary: true },
      { action: "retry-wrong", primary: false },
      { action: "pick-level", primary: false },
    ]);
  });
  it("failed full run with nothing wrong (timed out open item) has no retry-wrong", () => {
    expect(resultButtons({ mode: "full", passed: false, wrongCount: 0, hasNext: false }).map((b) => b.action)).toEqual(["restart", "pick-level"]);
  });
  it("passed: next lesson or roadmap, and pick another", () => {
    expect(resultButtons({ mode: "full", passed: true, wrongCount: 0, hasNext: true })).toEqual([
      { action: "next", primary: true },
      { action: "pick-level", primary: false },
    ]);
    expect(resultButtons({ mode: "full", passed: true, wrongCount: 0, hasNext: false })[0]?.action).toBe("roadmap");
  });
  it("retry run keeps redo-level and pick-another; retry-wrong first while something is wrong", () => {
    expect(resultButtons({ mode: "retry", passed: false, wrongCount: 1, hasNext: true }).map((b) => b.action)).toEqual(["retry-wrong", "restart", "pick-level"]);
    expect(resultButtons({ mode: "retry", passed: true, wrongCount: 0, hasNext: true })).toEqual([
      { action: "restart", primary: true },
      { action: "pick-level", primary: false },
    ]);
  });
});

describe("hrefs", () => {
  it("builds the picker and level routes", () => {
    expect(pickerHref("so-huu")).toBe("/lessons/so-huu/practice");
    expect(levelHref("so-huu", "medium")).toBe("/lessons/so-huu/practice/medium");
  });
});

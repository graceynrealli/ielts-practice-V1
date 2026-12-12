import type { Exercise } from "@ielts/shared";
import { hasLevels, levelCards, parseDifficulty, resultButtons, verdictText } from "../lib/difficulty-view";
import { xpChipLabel, xpChipText, xpLine } from "../lib/xp-view";

const ex = (difficulty: Exercise["difficulty"], questions: number): Exercise =>
  ({
    type: "fill", difficulty, title: "T", instruction: "i",
    items: Array.from({ length: questions }, () => ({ prompt: "p ___", answers: ["a"], explanation: "e" })),
  }) as unknown as Exercise;

const config = { easy: 10, medium: 20, hard: 30 };

describe("parseDifficulty", () => {
  it("accepts the three levels (also as a one-item array) and rejects the rest", () => {
    expect(parseDifficulty("easy")).toBe("easy");
    expect(parseDifficulty(["hard"])).toBe("hard");
    expect(parseDifficulty("EASY")).toBeNull();
    expect(parseDifficulty(undefined)).toBeNull();
  });
});

describe("levelCards", () => {
  it("lists Dễ, Vừa, Khó in order with question counts that include every level of the difficulty", () => {
    const cards = levelCards({ exercises: [ex("hard", 2), ex("easy", 3), ex("easy", 1), ex("medium", 4)] }, [], config);
    expect(cards.map((c) => [c.label, c.questions, c.levels])).toEqual([
      ["Dễ", "4 câu", "2 cấp"],
      ["Vừa", "4 câu", "1 cấp"],
      ["Khó", "2 câu", "1 cấp"],
    ]);
  });

  it("hides a difficulty with no exercise; a lesson with none has no cards", () => {
    const cards = levelCards({ exercises: [ex("easy", 1), ex("hard", 1)] }, [], config);
    expect(cards.map((c) => c.difficulty)).toEqual(["easy", "hard"]);
    expect(levelCards({ exercises: [] }, [], config)).toEqual([]);
    expect(hasLevels({ exercises: [] })).toBe(false);
    expect(hasLevels({ exercises: [ex("medium", 1)] })).toBe(true);
  });

  it("states Chưa làm, Chưa đạt or Đạt from the level results, in the spoken label too", () => {
    const cards = levelCards(
      { exercises: [ex("easy", 1), ex("medium", 1), ex("hard", 1)] },
      [{ difficulty: "easy", status: "passed" }, { difficulty: "medium", status: "attempted" }],
      config,
    );
    expect(cards.map((c) => c.statusText)).toEqual(["Đạt", "Chưa đạt", "Chưa làm"]);
    expect(cards[0]?.accessibilityLabel).toBe("Mức Dễ, 1 câu, 1 cấp, tối đa +10 XP, Đạt");
    expect(cards[0]?.baseLabel).toBe("Mức Dễ, 1 câu, 1 cấp, tối đa +10 XP");
  });

  it("shows the XP of the loaded config, not a fixed number", () => {
    const [card] = levelCards({ exercises: [ex("easy", 1)] }, null, { easy: 15, medium: 20, hard: 30 });
    expect(card?.xpText).toBe("tối đa +15 XP");
  });
});

describe("resultButtons (AC10)", () => {
  it("failed: retry the level first, then the wrong items, then another level", () => {
    expect(resultButtons({ passed: false, hasWrong: true, hasNext: true })).toEqual(["retry-level", "retry-wrong", "other-level"]);
    expect(resultButtons({ passed: false, hasWrong: false, hasNext: true })).toEqual(["retry-level", "other-level"]);
  });

  it("passed: next lesson or roadmap first, then another level", () => {
    expect(resultButtons({ passed: true, hasWrong: false, hasNext: true })).toEqual(["next", "other-level"]);
    expect(resultButtons({ passed: true, hasWrong: false, hasNext: false })).toEqual(["roadmap", "other-level"]);
  });

  it("names the level and the verdict in words", () => {
    expect(verdictText("medium", true)).toBe("Mức Vừa: Đạt");
    expect(verdictText("hard", false)).toBe("Mức Khó: Chưa đạt (cần đúng hết)");
  });
});

describe("xpLine (spec section 7, AC48)", () => {
  const pass = { passed: true, retry: false };
  it("first pass: the real number, read as points", () => {
    expect(xpLine(pass, { kind: "got", xpAwarded: 20, firstPass: true })).toEqual({
      text: "+20 XP", accessibilityLabel: "Nhận thêm 20 điểm XP", gain: true,
    });
  });
  it("passing again: no number, says it was received", () => {
    expect(xpLine(pass, { kind: "got", xpAwarded: 0, firstPass: false })?.text).toBe("Bạn đã nhận XP của mức này rồi");
  });
  it("a level worth 0 XP shows no line", () => {
    expect(xpLine(pass, { kind: "got", xpAwarded: 0, firstPass: true })).toBeNull();
  });
  it("saving, not yet synced, and unknown", () => {
    expect(xpLine(pass, null)?.text).toBe("Đang tính XP...");
    expect(xpLine(pass, { kind: "later" })?.text).toBe("XP sẽ cập nhật khi đồng bộ");
    expect(xpLine(pass, { kind: "unknown" })).toBeNull();
  });
  it("no line when failed or in a retry of wrong items", () => {
    expect(xpLine({ passed: false, retry: false }, { kind: "got", xpAwarded: 20, firstPass: true })).toBeNull();
    expect(xpLine({ passed: true, retry: true }, { kind: "got", xpAwarded: 20, firstPass: true })).toBeNull();
  });
  it("chip text and label", () => {
    expect(xpChipText(120)).toBe("120 XP");
    expect(xpChipLabel(120)).toBe("Tổng 120 điểm XP");
    expect(xpChipText(0)).toBe("0 XP");
  });
});

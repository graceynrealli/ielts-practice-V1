import { describe, expect, it } from "vitest";
import type { Exercise } from "./lesson";
import { buildAnswers, gradeItem, canComplete, isPassed, scoreOf, timedOutResult, timeLimitSeconds, type PracticeResult } from "./practice";

const choice: Exercise = {
  type: "choice",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ prompt: "p", options: ["a", "b", "c"], answer: 1, explanation: "e" }],
};
const fill: Exercise = {
  type: "fill",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ prompt: "p", answers: ["Hello"], explanation: "e" }],
};
const fix: Exercise = {
  type: "fix",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ sentence: "She go to school.", wrongIndex: 1, correction: "goes", explanation: "e" }],
};
const order: Exercise = {
  type: "order",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [
    { prompt: "p", words: ["is", "This", "mine", "book"], answer: "This book is mine.", explanation: "e" },
  ],
};
const tap: Exercise = {
  type: "tap",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ sentence: "She likes tea.", answerIndex: 1, explanation: "e" }],
};
const fixRemove: Exercise = {
  type: "fix",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ sentence: "She has a long hair.", wrongIndex: 2, correction: "bỏ a", remove: true, explanation: "e" }],
};
const fixAccepted: Exercise = {
  type: "fix",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [
    {
      sentence: "He have a dog.",
      wrongIndex: 1,
      correction: "has",
      accepted: ["has", "has got"],
      explanation: "e",
    },
  ],
};
const orderAlso: Exercise = {
  type: "order",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [
    {
      prompt: "p",
      words: ["are", "These", "new", "books"],
      answer: "These books are new.",
      alsoAccept: ["These are new books."],
      explanation: "e",
    },
  ],
};
const translate: Exercise = {
  type: "translate",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ prompt: "p", answers: ["This is my book"], modelAnswer: "This is my book." }],
};
const open: Exercise = {
  type: "open",
  difficulty: "easy",
  title: "t",
  instruction: "i",
  items: [{ prompt: "p", rubric: "r" }],
};

describe("gradeItem", () => {
  it("choice: correct only when index equals answer", () => {
    expect(gradeItem(choice, 0, { type: "choice", index: 1 }).correct).toBe(true);
    expect(gradeItem(choice, 0, { type: "choice", index: 0 }).correct).toBe(false);
  });

  it("fill: ignores case and punctuation, rejects empty", () => {
    expect(gradeItem(fill, 0, { type: "fill", text: "hello." }).correct).toBe(true);
    expect(gradeItem(fill, 0, { type: "fill", text: "hi" }).correct).toBe(false);
    expect(gradeItem(fill, 0, { type: "fill", text: "  " }).correct).toBe(false);
  });

  it("fix: needs both the right word position and the right correction", () => {
    expect(gradeItem(fix, 0, { type: "fix", wordIndex: 1, text: "goes" }).correct).toBe(true);
    expect(gradeItem(fix, 0, { type: "fix", wordIndex: 1, text: "Goes" }).correct).toBe(true);
    expect(gradeItem(fix, 0, { type: "fix", wordIndex: 0, text: "goes" }).correct).toBe(false);
    expect(gradeItem(fix, 0, { type: "fix", wordIndex: 1, text: "went" }).correct).toBe(false);
    expect(gradeItem(fix, 0, { type: "fix", wordIndex: 1, text: "" }).correct).toBe(false);
  });

  it("order: ignores case and punctuation of the joined sentence", () => {
    const words = ["This", "book", "is", "mine"];
    expect(gradeItem(order, 0, { type: "order", words }).correct).toBe(true);
    expect(gradeItem(order, 0, { type: "order", words: ["This", "book", "is", "mine."] }).correct).toBe(true);
    expect(gradeItem(order, 0, { type: "order", words: ["book", "This", "is", "mine"] }).correct).toBe(false);
    expect(gradeItem(order, 0, { type: "order", words: [] }).correct).toBe(false);
  });

  it("tap: correct only when wordIndex equals answerIndex", () => {
    expect(gradeItem(tap, 0, { type: "tap", wordIndex: 1 }).correct).toBe(true);
    expect(gradeItem(tap, 0, { type: "tap", wordIndex: 0 }).correct).toBe(false);
    expect(gradeItem(tap, 0, { type: "tap", wordIndex: 2 }).correct).toBe(false);
    expect(() => gradeItem(tap, 0, { type: "choice", index: 1 })).toThrow();
  });

  it("fix.remove: only the tapped word matters, text is ignored", () => {
    expect(gradeItem(fixRemove, 0, { type: "fix", wordIndex: 2, text: "" }).correct).toBe(true);
    expect(gradeItem(fixRemove, 0, { type: "fix", wordIndex: 2, text: "anything" }).correct).toBe(true);
    expect(gradeItem(fixRemove, 0, { type: "fix", wordIndex: 3, text: "" }).correct).toBe(false);
  });

  it("fix.accepted: any listed typing is right, correction is no longer the only one", () => {
    expect(gradeItem(fixAccepted, 0, { type: "fix", wordIndex: 1, text: "has" }).correct).toBe(true);
    expect(gradeItem(fixAccepted, 0, { type: "fix", wordIndex: 1, text: "Has got" }).correct).toBe(true);
    expect(gradeItem(fixAccepted, 0, { type: "fix", wordIndex: 1, text: "had" }).correct).toBe(false);
    expect(gradeItem(fixAccepted, 0, { type: "fix", wordIndex: 0, text: "has" }).correct).toBe(false);
  });

  it("order.alsoAccept: answer and each alternative are right, others are not", () => {
    const grade = (words: string[]) => gradeItem(orderAlso, 0, { type: "order", words }).correct;
    expect(grade(["These", "books", "are", "new"])).toBe(true);
    expect(grade(["These", "are", "new", "books."])).toBe(true);
    expect(grade(["new", "These", "are", "books"])).toBe(false);
  });

  it("translate: matches answers, otherwise falls back to self-marking", () => {
    const auto = gradeItem(translate, 0, { type: "translate", text: "this is my book!" });
    expect(auto.correct).toBe(true);
    expect(auto.selfMarked).toBeUndefined();

    const wrong = gradeItem(translate, 0, { type: "translate", text: "that is book" });
    expect(wrong.correct).toBe(false);

    const self = gradeItem(translate, 0, { type: "translate", text: "that is book", selfMarked: true });
    expect(self.correct).toBe(true);
    expect(self.selfMarked).toBe(true);

    const selfNo = gradeItem(translate, 0, { type: "translate", text: "x", selfMarked: false });
    expect(selfNo.correct).toBe(false);
    expect(selfNo.selfMarked).toBeUndefined();
  });

  it("translate: a matching answer is not flagged as self-marked", () => {
    const r = gradeItem(translate, 0, { type: "translate", text: "This is my book", selfMarked: true });
    expect(r.correct).toBe(true);
    expect(r.selfMarked).toBeUndefined();
  });

  it("open: never graded", () => {
    expect(gradeItem(open, 0, { type: "open", text: "anything" }).correct).toBeNull();
  });

  it("throws on type mismatch or bad item index", () => {
    expect(() => gradeItem(choice, 0, { type: "fill", text: "x" })).toThrow();
    expect(() => gradeItem(choice, 5, { type: "choice", index: 0 })).toThrow();
    expect(() => gradeItem(choice, -1, { type: "choice", index: 0 })).toThrow();
  });
});

const entry = (correct: boolean | null): PracticeResult => ({
  levelIndex: 0,
  itemIndex: 0,
  response: { type: "open", text: "" },
  correct,
});

describe("scoreOf", () => {
  it("rounds correct / gradable * 100", () => {
    expect(scoreOf([entry(true), entry(false), entry(false)])).toBe(33);
    expect(scoreOf([entry(true), entry(true), entry(false)])).toBe(67);
    expect(scoreOf([entry(true)])).toBe(100);
    expect(scoreOf([entry(false)])).toBe(0);
  });
  it("excludes open items from the denominator", () => {
    expect(scoreOf([entry(true), entry(null), entry(null)])).toBe(100);
    expect(scoreOf([entry(true), entry(false), entry(null)])).toBe(50);
  });
  it("returns null when nothing is gradable", () => {
    expect(scoreOf([entry(null), entry(null)])).toBeNull();
    expect(scoreOf([])).toBeNull();
  });
});

describe("buildAnswers", () => {
  it("keys by level:item and shapes values per type", () => {
    const results: PracticeResult[] = [
      { levelIndex: 0, itemIndex: 3, response: { type: "choice", index: 2 }, correct: false },
      { levelIndex: 1, itemIndex: 0, response: { type: "fill", text: "hello" }, correct: true },
      { levelIndex: 2, itemIndex: 1, response: { type: "fix", wordIndex: 1, text: "goes" }, correct: true },
      { levelIndex: 3, itemIndex: 0, response: { type: "order", words: ["a", "b"] }, correct: false },
      {
        levelIndex: 4,
        itemIndex: 0,
        response: { type: "translate", text: "x", selfMarked: true },
        correct: true,
        selfMarked: true,
      },
      { levelIndex: 5, itemIndex: 0, response: { type: "open", text: "my answer" }, correct: null },
      { levelIndex: 6, itemIndex: 2, response: { type: "tap", wordIndex: 3 }, correct: true },
    ];
    expect(buildAnswers(results)).toEqual({
      "0:3": { value: 2, correct: false },
      "1:0": { value: "hello", correct: true },
      "2:1": { value: { wordIndex: 1, text: "goes" }, correct: true },
      "3:0": { value: "a b", correct: false },
      "4:0": { value: "x", correct: true, selfMarked: true },
      "5:0": { value: "my answer", correct: null },
      "6:2": { value: 3, correct: true },
    });
  });

  it("works end to end with gradeItem", () => {
    const r = gradeItem(fix, 0, { type: "fix", wordIndex: 2, text: "goes" });
    const answers = buildAnswers([{ levelIndex: 0, itemIndex: 0, ...r }]);
    expect(answers["0:0"]).toEqual({ value: { wordIndex: 2, text: "goes" }, correct: false });
  });

  it("later result for the same key wins (retry)", () => {
    const a = entry(false);
    const b = { ...entry(true) };
    expect(buildAnswers([a, b])["0:0"]?.correct).toBe(true);
  });
});

describe("time limits and pass mark", () => {
  it("gives every timed type a limit and leaves open items untimed", () => {
    expect(timeLimitSeconds("choice")).toBe(20);
    expect(timeLimitSeconds("translate")).toBe(90);
    expect(timeLimitSeconds("open")).toBeNull();
  });

  it("lists the whole time table", () => {
    const types = ["choice", "tap", "fill", "fix", "order", "translate", "open"] as const;
    expect(types.map((t) => timeLimitSeconds(t))).toEqual([20, 20, 30, 45, 45, 90, null]);
  });

  it("completes only on a passing full run", () => {
    const pass = [{ correct: true }, { correct: true }];
    const fail = [{ correct: true }, { correct: false }];
    expect(canComplete("full", pass)).toBe(true);
    expect(canComplete("full", fail)).toBe(false);
    expect(canComplete("retry", pass)).toBe(false);
    expect(isPassed([])).toBe(true);
  });

  it("passes only when every gradable item is right, even if the score rounds to 100", () => {
    const mk = (right: number, total: number) => Array.from({ length: total }, (_, i) => ({ correct: i < right }));
    expect(isPassed(mk(10, 10))).toBe(true);
    expect(isPassed(mk(9, 10))).toBe(false);
    expect(isPassed(mk(199, 200))).toBe(false);
    expect(isPassed([{ correct: true }, { correct: null }])).toBe(true);
    expect(isPassed([{ correct: null }])).toBe(true);
  });

  it("builds a wrong timed-out result and sends an empty string as its value", () => {
    const exercise: Exercise = { type: "choice", difficulty: "easy", title: "A", instruction: "i", items: [{ prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" }] };
    const result = timedOutResult(exercise, { type: "choice", index: 0 });
    expect(result).toMatchObject({ correct: false, timedOut: true });
    expect(timedOutResult(exercise, null).response).toEqual({ type: "choice", index: -1 });
    expect(buildAnswers([{ ...result, levelIndex: 0, itemIndex: 0 }])["0:0"]).toEqual({ value: "", correct: false });
  });
});

describe("gradeItem fix with alsoWrong", () => {
  const exercise = {
    type: "fix" as const,
    difficulty: "easy" as const,
    title: "t",
    instruction: "i",
    items: [
      { sentence: "She go to school every days", wrongIndex: 1, correction: "goes", alsoWrong: [{ index: 5, correction: "day" }], explanation: "e" },
    ],
  };
  const grade = (wordIndex: number, text: string) => gradeItem(exercise, 0, { type: "fix", wordIndex, text }).correct;
  it("grades each plausible wrong word against its own correction", () => {
    expect(grade(1, "goes")).toBe(true);
    expect(grade(5, "day")).toBe(true);
    expect(grade(5, "goes")).toBe(false);
    expect(grade(2, "goes")).toBe(false);
  });
});

describe("buildAnswers with indexMap (AC26)", () => {
  const results: PracticeResult[] = [
    { levelIndex: 0, itemIndex: 1, response: { type: "choice", index: 2 }, correct: true },
    { levelIndex: 1, itemIndex: 0, response: { type: "fill", text: "x" }, correct: false },
  ];
  it("translates filtered indexes back to the original lesson index", () => {
    // Filtered exercise 0 is lesson exercise 3, filtered exercise 1 is lesson exercise 5.
    expect(Object.keys(buildAnswers(results, [3, 5])).sort()).toEqual(["3:1", "5:0"]);
  });
  it("is unchanged without a map", () => {
    expect(Object.keys(buildAnswers(results)).sort()).toEqual(["0:1", "1:0"]);
  });
  it("falls back to the given index when the map has no entry", () => {
    expect(Object.keys(buildAnswers(results, [4])).sort()).toEqual(["1:0", "4:1"]);
  });
});

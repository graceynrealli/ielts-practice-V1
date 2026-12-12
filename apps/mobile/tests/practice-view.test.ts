import { initialState, startRetry, type Exercise, type PracticeResult } from "@ielts/shared";
import {
  bubbleQuestion, continueLabel, introFacts, lastAnswerWrong, moodFor, progressFraction, progressLabel, scoreLine,
  sheetTitle, sheetTone, timedOutCount, verdictLabel, xpOf,
} from "../lib/practice-view";

const exercises: Exercise[] = [
  { type: "choice", difficulty: "easy", title: "A", instruction: "i", items: [{ prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" }] },
];
const res = (correct: boolean | null, selfMarked?: boolean): PracticeResult => ({
  response: { type: "fill", text: "x" }, correct, levelIndex: 0, itemIndex: 0, ...(selfMarked ? { selfMarked } : {}),
});

describe("practice-view", () => {
  it("labels progress for a full run and a retry", () => {
    const s = initialState(exercises);
    expect(progressLabel(s, exercises)).toBe("Cấp 1/1 · Câu 1/1");
    const retry = startRetry({ ...s, results: [res(false)] });
    expect(progressLabel(retry, exercises)).toBe("Làm lại câu sai · Câu 1/1");
  });

  it("verdicts carry words and marks, not only colour", () => {
    expect(verdictLabel(res(true))).toBe("✓ Đúng rồi!");
    expect(verdictLabel(res(true, true))).toBe("✓ Bạn tự đánh giá: đúng ý");
    expect(verdictLabel(res(false))).toBe("✗ Chưa đúng");
    expect(verdictLabel(res(null))).toBe("Đã nộp. Câu này không chấm điểm.");
  });

  it("picks the continue label", () => {
    expect(continueLabel("open", true, false)).toBe("Mình đã đối chiếu");
    expect(continueLabel("choice", true, false)).toBe("Xong cấp này");
    expect(continueLabel("choice", true, true)).toBe("Xem kết quả");
    expect(continueLabel("choice", false, false)).toBe("Câu tiếp");
  });

  it("formats the score line", () => {
    expect(scoreLine(null)).toBe("Bạn đã làm xong.");
    expect(scoreLine(50)).toBe("Điểm: 50%");
  });
});

describe("practice-view (game UI)", () => {
  const withFlags = (flags: Partial<PracticeResult>): PracticeResult => ({ ...res(false), ...flags });

  it("labels a timeout in the verdict and the sheet", () => {
    const out = withFlags({ timedOut: true });
    expect(verdictLabel(out)).toBe("✗ Hết giờ rồi!");
    expect(sheetTitle(out)).toBe("Hết giờ rồi!");
    expect(sheetTone(out)).toBe("out");
  });

  it("titles and tones for right, wrong, self-marked and ungraded", () => {
    expect(sheetTitle(res(true))).toBe("Đúng rồi, giỏi quá!");
    expect(sheetTone(res(true))).toBe("right");
    expect(sheetTitle(res(false))).toBe("Chưa đúng");
    expect(sheetTone(res(false))).toBe("wrong");
    expect(sheetTitle(res(true, true))).toBe("Bạn tự đánh giá: đúng ý");
    expect(sheetTone(res(null))).toBe("neutral");
  });

  it("picks Mầm's mood", () => {
    expect(moodFor(undefined, "calm")).toBe("happy");
    expect(moodFor(undefined, "crit")).toBe("worry");
    expect(moodFor(res(true), null)).toBe("cheer");
    expect(moodFor(res(false), null)).toBe("sad");
    expect(moodFor(withFlags({ timedOut: true }), null)).toBe("time");
    expect(moodFor(res(null), null)).toBe("happy");
  });

  it("measures progress inside the level and turns red after a wrong answer", () => {
    const two: Exercise[] = [
      { type: "choice", difficulty: "easy", title: "A", instruction: "i", items: [
        { prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" },
        { prompt: "q", options: ["a", "b"], answer: 0, explanation: "e" },
      ] },
    ];
    const s = initialState(two);
    expect(progressFraction(s, two)).toBe(0);
    expect(lastAnswerWrong(s)).toBe(false);
    const after = { ...s, results: [res(false)] };
    expect(progressFraction(after, two)).toBe(0.5);
    expect(lastAnswerWrong(after)).toBe(true);
  });

  it("states the time limit in the level intro; open items have none", () => {
    expect(introFacts(exercises[0] as Exercise)).toEqual({ count: "1 câu", time: "tối đa 20 giây mỗi câu", pass: "Đạt khi đúng hết" });
    const open = { type: "open", title: "O", instruction: "i", items: [{ prompt: "p", rubric: "r" }] } as unknown as Exercise;
    expect(introFacts(open).time).toBe("không tính giờ");
  });

  it("counts display-only XP and timeouts", () => {
    expect(xpOf([res(true), res(true), res(false), res(null)])).toBe(20);
    expect(timedOutCount([res(false), withFlags({ timedOut: true })])).toBe(1);
  });

  it("shows the question in the bubble; tap and fix use a fixed line", () => {
    expect(bubbleQuestion(exercises[0] as Exercise, 0)).toBe("p");
    const tap = { type: "tap", title: "T", instruction: "i", items: [{ sentence: "a b", answerIndex: 0, explanation: "e" }] } as unknown as Exercise;
    expect(bubbleQuestion(tap, 0)).toBe("Chạm vào một từ");
  });
});

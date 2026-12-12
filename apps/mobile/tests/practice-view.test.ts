import { initialState, startRetry, type Exercise, type PracticeResult } from "@ielts/shared";
import { continueLabel, progressLabel, scoreLine, verdictLabel } from "../lib/practice-view";

const exercises: Exercise[] = [
  { type: "choice", title: "A", instruction: "i", items: [{ prompt: "p", options: ["a", "b"], answer: 0, explanation: "e" }] },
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

import { PASS_SCORE, timeLimitSeconds, type Exercise, type PracticeResult, type PracticeState } from "@ielts/shared";
import type { Urgency } from "../components/practice/countdown";
import type { SheetTone } from "../components/practice/feedback-sheet";
import type { Mood } from "../components/practice/mascot";

/** "Cấp 1/3 · Câu 2/5", or the retry counter. */
export const progressLabel = (state: PracticeState, exercises: readonly Exercise[]): string => {
  if (state.mode === "retry") return `Làm lại câu sai · Câu ${state.cursor + 1}/${state.queue.length}`;
  const count = exercises[state.levelIndex]?.items.length ?? 0;
  return `Cấp ${state.levelIndex + 1}/${exercises.length} · Câu ${state.itemIndex + 1}/${count}`;
};

/** Verdict as words (never colour alone): the mark and the sentence are both read aloud. */
export const verdictLabel = (result: PracticeResult): string => {
  if (result.timedOut === true) return "✗ Hết giờ rồi!";
  if (result.correct === null) return "Đã nộp. Câu này không chấm điểm.";
  if (result.correct) return result.selfMarked === true ? "✓ Bạn tự đánh giá: đúng ý" : "✓ Đúng rồi!";
  return "✗ Chưa đúng";
};

/** Label of the main button after the learner checked an item. */
export const continueLabel = (type: Exercise["type"], isLastItem: boolean, retrying: boolean): string => {
  if (type === "open") return "Mình đã đối chiếu";
  if (isLastItem) return retrying ? "Xem kết quả" : "Xong cấp này";
  return "Câu tiếp";
};

export const scoreLine = (score: number | null): string => (score === null ? "Bạn đã làm xong." : `Điểm: ${score}%`);

/** Share of the current level (or retry queue) already answered, 0..1: drives the progress bar. */
export const progressFraction = (state: PracticeState, exercises: readonly Exercise[]): number => {
  if (state.mode === "retry") return state.queue.length === 0 ? 0 : Math.min(1, state.results.length / state.queue.length);
  const count = exercises[state.levelIndex]?.items.length ?? 0;
  if (count === 0) return 0;
  const done = state.results.filter((r) => r.levelIndex === state.levelIndex).length;
  return Math.min(1, done / count);
};

/** The progress bar turns red when the last answer was wrong. */
export const lastAnswerWrong = (state: PracticeState): boolean => state.results[state.results.length - 1]?.correct === false;

export const sheetTone = (result: PracticeResult): SheetTone =>
  result.timedOut === true ? "out" : result.correct === null ? "neutral" : result.correct ? "right" : "wrong";

export const sheetTitle = (result: PracticeResult): string => {
  if (result.timedOut === true) return "Hết giờ rồi!";
  if (result.correct === null) return "Đã nộp bài";
  if (result.correct) return result.selfMarked === true ? "Bạn tự đánh giá: đúng ý" : "Đúng rồi, giỏi quá!";
  return "Chưa đúng";
};

/** Mầm's face: worried when time is nearly gone, then follows the verdict. */
export const moodFor = (result: PracticeResult | undefined, urgency: Urgency | null): Mood => {
  if (!result) return urgency === "crit" ? "worry" : "happy";
  if (result.timedOut === true) return "time";
  if (result.correct === null) return "happy";
  return result.correct ? "cheer" : "sad";
};

/** The question shown in the speech bubble (tap and fix show the sentence as words below it). */
export const bubbleQuestion = (exercise: Exercise, itemIndex: number): string => {
  switch (exercise.type) {
    case "tap": return "Chạm vào một từ";
    case "fix": return "Câu có một từ sai";
    case "choice":
    case "fill":
    case "order":
    case "translate":
    case "open":
      return exercise.items[itemIndex]?.prompt ?? "";
  }
};

/** Facts on the level intro screen, e.g. "tối đa 20 giây mỗi câu". */
export const introFacts = (exercise: Exercise): { count: string; time: string; pass: string } => {
  const limit = timeLimitSeconds(exercise.type);
  return {
    count: `${exercise.items.length} câu`,
    time: limit === null ? "không tính giờ" : `tối đa ${limit} giây mỗi câu`,
    pass: `Đạt từ ${PASS_SCORE}%`,
  };
};

/** XP is display only: +10 per right answer. Nothing is stored. */
export const XP_PER_RIGHT = 10;
export const xpOf = (results: readonly { correct: boolean | null }[]): number =>
  results.filter((r) => r.correct === true).length * XP_PER_RIGHT;

export const timedOutCount = (results: readonly { timedOut?: boolean }[]): number =>
  results.filter((r) => r.timedOut === true).length;

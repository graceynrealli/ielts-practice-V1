import type { Exercise, PracticeResult, PracticeState } from "@ielts/shared";

/** "Cấp 1/3 · Câu 2/5", or the retry counter. */
export const progressLabel = (state: PracticeState, exercises: readonly Exercise[]): string => {
  if (state.mode === "retry") return `Làm lại câu sai · Câu ${state.cursor + 1}/${state.queue.length}`;
  const count = exercises[state.levelIndex]?.items.length ?? 0;
  return `Cấp ${state.levelIndex + 1}/${exercises.length} · Câu ${state.itemIndex + 1}/${count}`;
};

/** Verdict as words (never colour alone): the mark and the sentence are both read aloud. */
export const verdictLabel = (result: PracticeResult): string => {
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

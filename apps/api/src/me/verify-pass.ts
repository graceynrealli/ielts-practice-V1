import { exercisesForDifficulty, gradeItem, type Difficulty, type Exercise, type ItemResponse, type Lesson } from "@ielts/shared";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Rebuilds what the learner submitted from the stored `AnswerRecord.value`; null when the shape does not fit the exercise type. */
const responseFrom = (type: Exercise["type"], record: Record<string, unknown>): ItemResponse | null => {
  const value = record["value"];
  switch (type) {
    case "choice":
      return typeof value === "number" && Number.isInteger(value) ? { type, index: value } : null;
    case "tap":
      return typeof value === "number" && Number.isInteger(value) ? { type, wordIndex: value } : null;
    case "fill":
    case "open":
      return typeof value === "string" ? { type, text: value } : null;
    case "translate":
      return typeof value === "string" ? { type, text: value, selfMarked: record["selfMarked"] === true } : null;
    case "order":
      return typeof value === "string" ? { type, words: value.split(/\s+/).filter(Boolean) } : null;
    case "fix":
      return isRecord(value) && typeof value["wordIndex"] === "number" && typeof value["text"] === "string"
        ? { type, wordIndex: value["wordIndex"], text: value["text"] }
        : null;
  }
};

/**
 * Whether a full attempt really passes a difficulty, decided from the submitted `answers` and the published
 * content, not from the client's `passed`: every graded item of every exercise at this difficulty must be
 * present and right. A translate item the learner marked as right counts as the client's own verdict
 * (FEAT-004 allows self-marking; the server cannot judge meaning).
 *
 * Returns `null` when the difficulty has nothing to grade (only `open` items): the server has no way to
 * check it, so the caller falls back to the client's `passed`.
 */
export const verifiedPass = (lesson: Lesson, difficulty: Difficulty, answers: Record<string, unknown>): boolean | null => {
  const { exercises, indexMap } = exercisesForDifficulty(lesson, difficulty);
  let graded = 0;
  for (const [position, exercise] of exercises.entries()) {
    if (exercise.type === "open") continue;
    const levelIndex = indexMap[position];
    for (let itemIndex = 0; itemIndex < exercise.items.length; itemIndex += 1) {
      graded += 1;
      const record = answers[`${levelIndex}:${itemIndex}`];
      if (!isRecord(record)) return false;
      const response = responseFrom(exercise.type, record);
      if (!response) return false;
      if (gradeItem(exercise, itemIndex, response).correct !== true) return false;
    }
  }
  return graded === 0 ? null : true;
};

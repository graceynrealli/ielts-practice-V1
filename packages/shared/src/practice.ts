import { isTextAnswerCorrect, normalizeAnswer } from "./grading";
import type { Exercise } from "./lesson";
import { fixTargets } from "./fix-targets";

/** What the learner submitted for one item, one shape per exercise type. */
export type ItemResponse =
  | { type: "choice"; index: number }
  | { type: "fill"; text: string }
  /** `wordIndex` counts words of `sentence.trim().split(/\s+/)`, same as the lesson schema. */
  | { type: "fix"; wordIndex: number; text: string }
  /** `wordIndex` counts words of `sentence.trim().split(/\s+/)`. */
  | { type: "tap"; wordIndex: number }
  /** Tapped words in the order the learner chose them. */
  | { type: "order"; words: readonly string[] }
  /** `selfMarked` is the learner's own "right meaning" verdict, used only when no answer matches. */
  | { type: "translate"; text: string; selfMarked?: boolean }
  | { type: "open"; text: string };

export interface ItemResult {
  response: ItemResponse;
  /** null for `open` items: they are not graded. */
  correct: boolean | null;
  /** true only when a `translate` item counted as correct because the learner self-marked it. */
  selfMarked?: boolean;
  /** true when the time limit ran out before the learner checked the answer: always wrong. */
  timedOut?: boolean;
}

/** A graded item together with its position in the lesson. */
export interface PracticeResult extends ItemResult {
  levelIndex: number;
  itemIndex: number;
}

export interface AnswerRecord {
  value: number | string | { wordIndex: number; text: string };
  correct: boolean | null;
  selfMarked?: boolean;
}

export const gradeItem = (exercise: Exercise, itemIndex: number, response: ItemResponse): ItemResult => {
  if (!Number.isInteger(itemIndex) || itemIndex < 0 || itemIndex >= exercise.items.length) {
    throw new RangeError(`itemIndex ${itemIndex} is out of range`);
  }
  if (response.type !== exercise.type) {
    throw new TypeError(`response type "${response.type}" does not match exercise type "${exercise.type}"`);
  }

  switch (exercise.type) {
    case "choice": {
      const item = exercise.items[itemIndex];
      if (!item || response.type !== "choice") throw new TypeError("type mismatch");
      return { response, correct: response.index === item.answer };
    }
    case "fill": {
      const item = exercise.items[itemIndex];
      if (!item || response.type !== "fill") throw new TypeError("type mismatch");
      return { response, correct: isTextAnswerCorrect(response.text, item.answers) };
    }
    case "fix": {
      const item = exercise.items[itemIndex];
      if (!item || response.type !== "fix") throw new TypeError("type mismatch");
      const target = fixTargets(item).find((t) => t.index === response.wordIndex);
      if (!target) return { response, correct: false };
      if (item.remove === true) return { response, correct: true };
      return { response, correct: isTextAnswerCorrect(response.text, target.accepted) };
    }
    case "tap": {
      const item = exercise.items[itemIndex];
      if (!item || response.type !== "tap") throw new TypeError("type mismatch");
      return { response, correct: response.wordIndex === item.answerIndex };
    }
    case "order": {
      const item = exercise.items[itemIndex];
      if (!item || response.type !== "order") throw new TypeError("type mismatch");
      const built = normalizeAnswer(response.words.join(" "));
      const accepted = [item.answer, ...(item.alsoAccept ?? [])].map(normalizeAnswer);
      return { response, correct: built.length > 0 && accepted.includes(built) };
    }
    case "translate": {
      const item = exercise.items[itemIndex];
      if (!item || response.type !== "translate") throw new TypeError("type mismatch");
      if (isTextAnswerCorrect(response.text, item.answers)) return { response, correct: true };
      if (response.selfMarked === true) return { response, correct: true, selfMarked: true };
      return { response, correct: false };
    }
    case "open": {
      if (response.type !== "open") throw new TypeError("type mismatch");
      return { response, correct: null };
    }
  }
};

/** A lesson passes only when every gradable item is right (100%); a timed-out item counts as wrong. */
export const PASS_SCORE = 100;

/** Seconds allowed for one item of this type; null means no limit (`open` items are never timed). */
export const timeLimitSeconds = (type: Exercise["type"]): number | null => {
  switch (type) {
    case "choice":
    case "tap":
      return 20;
    case "fill":
      return 30;
    case "fix":
    case "order":
      return 45;
    case "translate":
      return 90;
    case "open":
      return null;
  }
};

/** Empty answer of the right shape, for an item nobody answered in time. */
const emptyResponse = (type: Exercise["type"]): ItemResponse => {
  switch (type) {
    case "choice":
      return { type, index: -1 };
    case "tap":
      return { type, wordIndex: -1 };
    case "fix":
      return { type, wordIndex: -1, text: "" };
    case "order":
      return { type, words: [] };
    case "fill":
    case "translate":
    case "open":
      return { type, text: "" };
  }
};

/** Result for an item whose time ran out. `draft` is what the learner had so far; it is shown but never graded. */
export const timedOutResult = (exercise: Exercise, draft: ItemResponse | null): ItemResult => ({
  response: draft !== null && draft.type === exercise.type ? draft : emptyResponse(exercise.type),
  correct: false,
  timedOut: true,
});

/** true when every gradable item is right (exact, not rounded); a lesson with nothing gradable (only `open` items) always passes. */
export const isPassed = (results: readonly { correct: boolean | null }[]): boolean => {
  return results.every((r) => r.correct !== false);
};

/** Only a full run that passes may complete the lesson; a retry of wrong items is review and never does. */
export const canComplete = (mode: "full" | "retry", results: readonly { correct: boolean | null }[]): boolean =>
  mode === "full" && isPassed(results);

/** round(correct / gradable * 100). `open` items are not gradable; null when none are. */
export const scoreOf = (results: readonly { correct: boolean | null }[]): number | null => {
  const gradable = results.filter((r) => r.correct !== null);
  if (gradable.length === 0) return null;
  const right = gradable.filter((r) => r.correct === true).length;
  return Math.round((right / gradable.length) * 100);
};

const valueOf = (response: ItemResponse): AnswerRecord["value"] => {
  switch (response.type) {
    case "choice":
      return response.index;
    case "tap":
      return response.wordIndex;
    case "fix":
      return { wordIndex: response.wordIndex, text: response.text };
    case "order":
      return response.words.join(" ");
    case "fill":
    case "translate":
    case "open":
      return response.text;
  }
};

/**
 * Shape sent to the API: key "<levelIndex>:<itemIndex>". A later result for the same key wins.
 * When the flow ran on a filtered list (`exercisesForDifficulty`), pass its `indexMap` so keys use
 * the exercise index in the original lesson (AC26).
 */
export const buildAnswers = (
  results: readonly PracticeResult[],
  indexMap?: readonly number[],
): Record<string, AnswerRecord> => {
  const answers: Record<string, AnswerRecord> = {};
  for (const r of results) {
    // A timed-out item has no real answer: send "" so the contract (number | string | object) holds.
    const record: AnswerRecord = { value: r.timedOut === true ? "" : valueOf(r.response), correct: r.correct };
    if (r.selfMarked === true) record.selfMarked = true;
    answers[`${indexMap?.[r.levelIndex] ?? r.levelIndex}:${r.itemIndex}`] = record;
  }
  return answers;
};

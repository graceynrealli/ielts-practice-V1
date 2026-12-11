import { isTextAnswerCorrect, normalizeAnswer } from "./grading";
import type { Exercise } from "./lesson";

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
      if (response.wordIndex !== item.wrongIndex) return { response, correct: false };
      if (item.remove === true) return { response, correct: true };
      return { response, correct: isTextAnswerCorrect(response.text, item.accepted ?? [item.correction]) };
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

/** Shape sent to the API: key "<levelIndex>:<itemIndex>". A later result for the same key wins. */
export const buildAnswers = (results: readonly PracticeResult[]): Record<string, AnswerRecord> => {
  const answers: Record<string, AnswerRecord> = {};
  for (const r of results) {
    const record: AnswerRecord = { value: valueOf(r.response), correct: r.correct };
    if (r.selfMarked === true) record.selfMarked = true;
    answers[`${r.levelIndex}:${r.itemIndex}`] = record;
  }
  return answers;
};

import { gradeItem, type Exercise, type ItemResponse, type PracticeResult } from "@ielts/shared";

/** Exercise types this shell can play. The rest are added in a later task. */
export const SUPPORTED_TYPES: readonly Exercise["type"][] = ["choice", "fill", "order", "tap"];

export const isSupported = (exercise: Exercise): boolean => SUPPORTED_TYPES.includes(exercise.type);

export type Phase = "answering" | "checked" | "level-done" | "finished";

export interface PracticeState {
  levelIndex: number;
  itemIndex: number;
  phase: Phase;
  /** One result per checked item, in the order they were answered. */
  results: readonly PracticeResult[];
}

export const initialState = (): PracticeState => ({ levelIndex: 0, itemIndex: 0, phase: "answering", results: [] });

/** Words as the lesson schema counts them: split on whitespace. */
export const splitWords = (sentence: string): string[] => sentence.trim().split(/\s+/);

/** Grade the current item and move to "checked". No-op unless the learner is answering. */
export const check = (state: PracticeState, exercises: readonly Exercise[], response: ItemResponse): PracticeState => {
  if (state.phase !== "answering") return state;
  const exercise = exercises[state.levelIndex];
  if (!exercise) return state;
  const graded = gradeItem(exercise, state.itemIndex, response);
  const result: PracticeResult = { ...graded, levelIndex: state.levelIndex, itemIndex: state.itemIndex };
  return { ...state, phase: "checked", results: [...state.results, result] };
};

/** Skip the current item without grading (used for types not supported yet). */
export const skip = (state: PracticeState, exercises: readonly Exercise[]): PracticeState =>
  state.phase === "answering" ? advance({ ...state, phase: "checked" }, exercises) : state;

/** "Câu tiếp": next item of the level, or the level summary after the last item. */
export const advance = (state: PracticeState, exercises: readonly Exercise[]): PracticeState => {
  if (state.phase !== "checked") return state;
  const exercise = exercises[state.levelIndex];
  if (!exercise) return state;
  if (state.itemIndex + 1 < exercise.items.length) {
    return { ...state, itemIndex: state.itemIndex + 1, phase: "answering" };
  }
  return { ...state, phase: "level-done" };
};

/** "Cấp tiếp": first item of the next level, or finished after the last level. */
export const nextLevel = (state: PracticeState, exercises: readonly Exercise[]): PracticeState => {
  if (state.phase !== "level-done") return state;
  if (state.levelIndex + 1 < exercises.length) {
    return { ...state, levelIndex: state.levelIndex + 1, itemIndex: 0, phase: "answering" };
  }
  return { ...state, phase: "finished" };
};

export const resultFor = (state: PracticeState, levelIndex: number, itemIndex: number): PracticeResult | undefined =>
  state.results.find((r) => r.levelIndex === levelIndex && r.itemIndex === itemIndex);

/** "đúng x/y" for one level; only graded items count. */
export const levelTally = (state: PracticeState, levelIndex: number): { right: number; total: number } => {
  const graded = state.results.filter((r) => r.levelIndex === levelIndex && r.correct !== null);
  return { right: graded.filter((r) => r.correct === true).length, total: graded.length };
};

/** The answer to show after checking, as plain text. */
export const correctAnswerText = (exercise: Exercise, itemIndex: number): string => {
  switch (exercise.type) {
    case "choice": {
      const item = exercise.items[itemIndex];
      return item ? (item.options[item.answer] ?? "") : "";
    }
    case "fill": {
      const item = exercise.items[itemIndex];
      return item ? item.answers.join(" / ") : "";
    }
    case "order":
      return exercise.items[itemIndex]?.answer ?? "";
    case "tap": {
      const item = exercise.items[itemIndex];
      return item ? (splitWords(item.sentence)[item.answerIndex] ?? "") : "";
    }
    case "fix":
      return exercise.items[itemIndex]?.correction ?? "";
    case "translate":
      return exercise.items[itemIndex]?.modelAnswer ?? "";
    case "open":
      return exercise.items[itemIndex]?.sample ?? "";
  }
};

/** Explanation shown after checking; empty for types without one. */
export const explanationText = (exercise: Exercise, itemIndex: number): string => {
  switch (exercise.type) {
    case "choice":
    case "fill":
    case "order":
    case "tap":
    case "fix":
      return exercise.items[itemIndex]?.explanation ?? "";
    case "translate":
    case "open":
      return "";
  }
};

/** Text of the learner's own answer, for the feedback box. */
export const responseText = (exercise: Exercise, itemIndex: number, response: ItemResponse): string => {
  switch (response.type) {
    case "choice": {
      if (exercise.type !== "choice") return "";
      return exercise.items[itemIndex]?.options[response.index] ?? "";
    }
    case "tap": {
      if (exercise.type !== "tap") return "";
      const item = exercise.items[itemIndex];
      return item ? (splitWords(item.sentence)[response.wordIndex] ?? "") : "";
    }
    case "order":
      return response.words.join(" ");
    case "fill":
    case "translate":
    case "open":
    case "fix":
      return response.text;
  }
};

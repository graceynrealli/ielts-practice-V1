import { gradeItem, timedOutResult, type ItemResponse, type PracticeResult } from "./practice";
import type { Exercise } from "./lesson";
import { fixTargets } from "./fix-targets";
import type { Roadmap } from "./api";

/** Exercise types this shell can play: all of them. */
export const SUPPORTED_TYPES: readonly Exercise["type"][] = ["choice", "fill", "fix", "order", "tap", "translate", "open"];

export const isSupported = (exercise: Exercise): boolean => SUPPORTED_TYPES.includes(exercise.type);

export type Phase = "answering" | "checked" | "level-done" | "finished";

export interface Position { levelIndex: number; itemIndex: number }

export interface PracticeState {
  levelIndex: number;
  itemIndex: number;
  phase: Phase;
  /** One result per checked item, in the order they were answered. */
  results: readonly PracticeResult[];
  /** "full" plays every level; "retry" plays only `queue` (the items answered wrong). */
  mode: "full" | "retry";
  queue: readonly Position[];
  /** Index into `queue` while retrying. */
  cursor: number;
}

/** First level at or after `from` that has items (a level with no items is skipped), or -1. */
const playableLevel = (exercises: readonly Exercise[], from: number): number =>
  exercises.findIndex((e, i) => i >= from && e.items.length > 0);

/** Starts at the first level that has items. With no playable level the state is already "finished". */
export const initialState = (exercises: readonly Exercise[] = []): PracticeState => {
  const first = exercises.length === 0 ? 0 : playableLevel(exercises, 0);
  return {
    levelIndex: Math.max(first, 0), itemIndex: 0, results: [], mode: "full", queue: [], cursor: 0,
    phase: first === -1 ? "finished" : "answering",
  };
};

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

/** The time limit ran out: the current item counts as wrong. `draft` is kept for display only. No-op unless answering. */
export const timeUp = (state: PracticeState, exercises: readonly Exercise[], draft: ItemResponse | null = null): PracticeState => {
  if (state.phase !== "answering") return state;
  const exercise = exercises[state.levelIndex];
  if (!exercise || exercise.type === "open") return state;
  const result: PracticeResult = { ...timedOutResult(exercise, draft), levelIndex: state.levelIndex, itemIndex: state.itemIndex };
  return { ...state, phase: "checked", results: [...state.results, result] };
};

/** Skip the current item without grading (used for types not supported yet). */
export const skip = (state: PracticeState, exercises: readonly Exercise[]): PracticeState =>
  state.phase === "answering" ? advance({ ...state, phase: "checked" }, exercises) : state;

/** "Câu tiếp": next item of the level (or of the retry queue), or the summary after the last one. */
export const advance = (state: PracticeState, exercises: readonly Exercise[]): PracticeState => {
  if (state.phase !== "checked") return state;
  if (state.mode === "retry") {
    const next = state.queue[state.cursor + 1];
    if (!next) return { ...state, phase: "finished" };
    return { ...state, ...next, cursor: state.cursor + 1, phase: "answering" };
  }
  const exercise = exercises[state.levelIndex];
  if (!exercise) return state;
  if (state.itemIndex + 1 < exercise.items.length) {
    return { ...state, itemIndex: state.itemIndex + 1, phase: "answering" };
  }
  return { ...state, phase: "level-done" };
};

/** "Cấp tiếp": first item of the next level that has items, or finished after the last level. */
export const nextLevel = (state: PracticeState, exercises: readonly Exercise[]): PracticeState => {
  if (state.phase !== "level-done") return state;
  const next = playableLevel(exercises, state.levelIndex + 1);
  if (next === -1) return { ...state, phase: "finished" };
  return { ...state, levelIndex: next, itemIndex: 0, phase: "answering" };
};

/** Items answered wrong (graded and not correct), in lesson order. Open items are never wrong. */
export const wrongResults = (state: PracticeState): PracticeResult[] =>
  state.results
    .filter((r) => r.correct === false)
    .sort((a, b) => a.levelIndex - b.levelIndex || a.itemIndex - b.itemIndex);

/** "Làm lại câu sai": a fresh run over only the wrong items. No-op when nothing was wrong. */
export const startRetry = (state: PracticeState): PracticeState => {
  const queue = wrongResults(state).map(({ levelIndex, itemIndex }) => ({ levelIndex, itemIndex }));
  const first = queue[0];
  if (!first) return state;
  return { ...first, phase: "answering", results: [], mode: "retry", queue, cursor: 0 };
};

/** Translate only: the learner's own verdict after seeing the model answer. "right" counts as correct. */
export const selfMark = (state: PracticeState, exercises: readonly Exercise[], right: boolean): PracticeState => {
  if (state.phase !== "checked" || !right) return state;
  const exercise = exercises[state.levelIndex];
  const current = resultFor(state, state.levelIndex, state.itemIndex);
  if (!exercise || exercise.type !== "translate" || !current || current.response.type !== "translate") return state;
  if (current.timedOut === true) return state;
  const graded = gradeItem(exercise, state.itemIndex, { ...current.response, selfMarked: true });
  return {
    ...state,
    results: state.results.map((r) => (r === current ? { ...graded, levelIndex: r.levelIndex, itemIndex: r.itemIndex } : r)),
  };
};

/** Slug of the lesson after `lessonId` in the roadmap (levels then lessons, as served), if any. */
export const nextLessonSlug = (roadmap: Roadmap, lessonId: string): string | null => {
  const flat = roadmap.levels.flatMap((l) => l.lessons);
  const at = flat.findIndex((l) => l.id === lessonId);
  return at === -1 ? null : (flat[at + 1]?.slug ?? null);
};

export const resultFor = (state: PracticeState, levelIndex: number, itemIndex: number): PracticeResult | undefined =>
  state.results.find((r) => r.levelIndex === levelIndex && r.itemIndex === itemIndex);

/** "đúng x/y" for one level; only graded items count. */
export const levelTally = (state: PracticeState, levelIndex: number): { right: number; total: number } => {
  const graded = state.results.filter((r) => r.levelIndex === levelIndex && r.correct !== null);
  return { right: graded.filter((r) => r.correct === true).length, total: graded.length };
};

/** The question as plain text, for the list of wrong answers. */
export const promptText = (exercise: Exercise, itemIndex: number): string => {
  switch (exercise.type) {
    case "tap":
    case "fix":
      return exercise.items[itemIndex]?.sentence ?? "";
    case "choice":
    case "fill":
    case "order":
    case "translate":
    case "open":
      return exercise.items[itemIndex]?.prompt ?? "";
  }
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
    case "fix": {
      const item = exercise.items[itemIndex];
      if (!item) return "";
      const words = splitWords(item.sentence);
      return fixTargets(item)
        .map((t) => {
          const wrong = words[t.index] ?? "";
          return item.remove === true ? `bỏ từ "${wrong}"` : `${wrong} → ${t.correction}`;
        })
        .join(" / ");
    }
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

/** Hint for the current item, when the item has one. */
export const hintText = (exercise: Exercise, itemIndex: number): string => {
  switch (exercise.type) {
    case "fix":
    case "translate":
      return exercise.items[itemIndex]?.hint ?? "";
    default:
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
    case "fix": {
      if (exercise.type !== "fix") return response.text;
      const item = exercise.items[itemIndex];
      const word = item ? (splitWords(item.sentence)[response.wordIndex] ?? "") : "";
      return response.text.trim() === "" ? word : `${word} → ${response.text}`;
    }
    case "order":
      return response.words.join(" ");
    case "fill":
    case "translate":
    case "open":
      return response.text;
  }
};

import type { LessonSegment } from "@ielts/shared";

/** One step of the lesson page: a reading segment, or the final "Bài tập" step. */
export type LessonStep =
  | { kind: "segment"; id: string; title: string; segment: LessonSegment }
  | { kind: "practice"; id: string; title: string };

export const PRACTICE_STEP_TITLE = "Bài tập";

/** Segments first, then the practice step when the lesson has questions. */
export const buildSteps = (segments: readonly LessonSegment[], hasPractice: boolean): LessonStep[] => {
  const steps: LessonStep[] = segments.map((segment) => ({ kind: "segment", id: segment.id, title: segment.title, segment }));
  if (hasPractice) steps.push({ kind: "practice", id: "practice", title: PRACTICE_STEP_TITLE });
  return steps;
};

export interface StepState {
  count: number;
  current: number;
  /** Indices the learner has already been on (the current one is not "done" yet). */
  seen: readonly number[];
}

export type StepAction =
  | { type: "next" }
  | { type: "prev" }
  | { type: "goto"; index: number }
  /** Jump without marking earlier steps as read (a deep link such as `#phan-3`). */
  | { type: "reset"; index: number };

const clamp = (index: number, count: number): number => Math.min(Math.max(Math.trunc(index), 0), Math.max(count - 1, 0));

export const initialStepState = (count: number, start = 0): StepState => {
  const current = clamp(start, count);
  return { count, current, seen: [] };
};

export const stepReducer = (state: StepState, action: StepAction): StepState => {
  if (action.type === "reset") {
    const next = initialStepState(state.count, action.index);
    return next.current === state.current && state.seen.length === 0 ? state : next;
  }
  const target =
    action.type === "next" ? state.current + 1 : action.type === "prev" ? state.current - 1 : action.index;
  const current = clamp(Number.isFinite(target) ? target : state.current, state.count);
  if (current === state.current) return state;
  const seen = state.seen.includes(state.current) ? state.seen : [...state.seen, state.current];
  return { ...state, current, seen };
};

export type StepStatus = "done" | "current" | "todo";

export const stepStatus = (state: StepState, index: number): StepStatus =>
  index === state.current ? "current" : state.seen.includes(index) ? "done" : "todo";

/** Thick progress bar: "Phần 2 / 6" fills 2/6. */
export const stepFraction = (state: StepState): number => (state.count === 0 ? 0 : (state.current + 1) / state.count);

/** `#phan-2` is step index 1. Anything else (no hash, junk, out of range) gives null. */
export const parseStepHash = (hash: string, count: number): number | null => {
  const match = /^#phan-(\d{1,3})$/.exec(hash);
  if (!match) return null;
  const n = Number(match[1]);
  return n >= 1 && n <= count ? n - 1 : null;
};

export const stepHash = (index: number): string => `#phan-${index + 1}`;

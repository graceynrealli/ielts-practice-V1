import { useCallback, useEffect, useState } from "react";
import type { LessonSegment } from "@ielts/shared";

export const PRACTICE_STEP_ID = "practice";
export const PRACTICE_STEP_TITLE = "Bài tập";

export type Step =
  | { kind: "segment"; id: string; title: string; segment: LessonSegment }
  | { kind: "practice"; id: typeof PRACTICE_STEP_ID; title: typeof PRACTICE_STEP_TITLE };

/** The reading segments in order, then one "Bài tập" step when the lesson can be practised. */
export const buildSteps = (segments: readonly LessonSegment[], withPractice: boolean): Step[] => {
  const steps: Step[] = segments.map((segment) => ({ kind: "segment", id: segment.id, title: segment.title, segment }));
  if (withPractice) steps.push({ kind: "practice", id: PRACTICE_STEP_ID, title: PRACTICE_STEP_TITLE });
  return steps;
};

/** Keeps an index inside 0..count-1 (0 when there are no steps); non-integers are floored. */
export const clampIndex = (index: number, count: number): number =>
  count <= 0 || !Number.isFinite(index) ? 0 : Math.min(Math.max(Math.floor(index), 0), count - 1);

export type PillState = "done" | "current" | "todo";
export const pillState = (position: number, current: number): PillState =>
  position < current ? "done" : position === current ? "current" : "todo";

export const NEXT_STEP_LABEL = "Tiếp theo →";

export interface StepperView {
  index: number;
  count: number;
  canBack: boolean;
  isLast: boolean;
  /** Text of the next button; null on the last step. */
  nextLabel: string | null;
  /** Share of the lesson reached, counting the current step: step 2 of 6 is 2/6. */
  fraction: number;
  /** "Phần 2/6: Cách dùng", read out when the step changes. */
  progressLabel: string;
}

export const stepperView = (steps: readonly Step[], rawIndex: number): StepperView => {
  const count = steps.length;
  const index = clampIndex(rawIndex, count);
  const next = steps[index + 1];
  const current = steps[index];
  return {
    index,
    count,
    canBack: index > 0,
    isLast: count === 0 || index === count - 1,
    nextLabel: next ? NEXT_STEP_LABEL : null,
    fraction: count === 0 ? 0 : (index + 1) / count,
    progressLabel: current ? `Phần ${index + 1}/${count}: ${current.title}` : "",
  };
};

/** Current step index, with next/prev/go that never leave the range. Resets to the first step when the count changes. */
export const useStepper = (count: number) => {
  const [raw, setRaw] = useState(0);
  useEffect(() => setRaw(0), [count]);
  const index = clampIndex(raw, count);
  const next = useCallback(() => setRaw((i) => clampIndex(i + 1, count)), [count]);
  const prev = useCallback(() => setRaw((i) => clampIndex(i - 1, count)), [count]);
  const go = useCallback((i: number) => setRaw(clampIndex(i, count)), [count]);
  return { index, next, prev, go };
};

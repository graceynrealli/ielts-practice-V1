import type { Lesson } from "@ielts/shared";

// TODO(T009-5): set to true once app/lessons/[slug]/practice.tsx exists.
export const PRACTICE_ROUTE_READY = false;

/** The practice button shows only when the lesson has exercises (and the route exists). */
export const canPractice = (lesson: Pick<Lesson, "exercises">, routeReady: boolean = PRACTICE_ROUTE_READY): boolean =>
  routeReady && lesson.exercises.length > 0;

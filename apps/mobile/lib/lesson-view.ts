import type { Lesson } from "@ielts/shared";

export const PRACTICE_ROUTE_READY = true;

/** The practice button shows only when the lesson has exercises (and the route exists). */
export const canPractice = (lesson: Pick<Lesson, "exercises">, routeReady: boolean = PRACTICE_ROUTE_READY): boolean =>
  routeReady && lesson.exercises.length > 0;

import { DIFFICULTIES } from "../difficulty";
import type { CourseProgress } from "./schema";

/** One star for the cards and one per quiz difficulty. */
export const COURSE_MAX_STARS = 1 + DIFFICULTIES.length;

export const courseStars = (progress: CourseProgress | undefined): number =>
  progress ? (progress.cardsDone ? 1 : 0) + progress.passed.length : 0;

/** Ids of the lessons open to the learner: the first one, and each lesson whose previous cards are done. */
export const openCourseLessons = (lessons: readonly { id: string }[], progress: readonly CourseProgress[]): Set<string> => {
  const done = new Set(progress.filter((p) => p.cardsDone).map((p) => p.lessonId));
  return new Set(
    lessons
      .filter((lesson, i) => i === 0 || done.has(lesson.id) || done.has(lessons[i - 1]?.id ?? ""))
      .map((lesson) => lesson.id),
  );
};

/** Share of a deck's lessons whose cards are done, in whole percent. */
export const deckPercentDone = (deck: { id: string; lessonCount: number }, progress: readonly CourseProgress[]): number => {
  if (deck.lessonCount === 0) return 0;
  // A lesson id is `<deckId>-<number>`; a longer deck id that starts the same way is another deck.
  const done = progress.filter((p) => p.cardsDone && p.lessonId.startsWith(`${deck.id}-`) && /^\d+$/.test(p.lessonId.slice(deck.id.length + 1)));
  return Math.round((done.length / deck.lessonCount) * 100);
};

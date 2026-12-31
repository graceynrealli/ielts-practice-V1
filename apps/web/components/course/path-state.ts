import { openCourseLessons, type CourseProgress } from "@ielts/shared";

export type PathState = "done" | "current" | "open" | "locked";

/** "current" is the first open lesson whose cards are not done yet. */
export const lessonPathStates = (lessons: readonly { id: string }[], progress: readonly CourseProgress[]): Map<string, PathState> => {
  const open = openCourseLessons(lessons, progress);
  const done = new Set(progress.filter((p) => p.cardsDone).map((p) => p.lessonId));
  const current = lessons.find((l) => open.has(l.id) && !done.has(l.id))?.id;
  return new Map(lessons.map(({ id }) => [id, done.has(id) ? "done" : id === current ? "current" : open.has(id) ? "open" : "locked"]));
};

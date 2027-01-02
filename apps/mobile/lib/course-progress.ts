import { ApiError, courseProgressSchema, type ApiClient, type CourseProgress, type CourseQuizSubmit } from "@ielts/shared";
import type { KeyValueStore } from "./storage";

/** Course progress: the account when signed in, this device for a guest (no XP, FEAT-031 R9). */

export const COURSE_GUEST_KEY = "ielts.course.v1";

export type CourseDeps = {
  signedIn: boolean;
  store: KeyValueStore;
  api: Pick<ApiClient, "getCourseProgress" | "completeCourseCards" | "submitCourseQuiz">;
};

/** `xp` is what the server gave; a guest gets none. */
export type CourseSaved = { status: "saved"; xp: number } | { status: "guest" } | { status: "failed" }
  /** 409: the lesson changed since it was loaded, so sending again cannot work. */
  | { status: "stale" };

const failureOf = (error: unknown): CourseSaved => ({ status: error instanceof ApiError && error.status === 409 ? "stale" : "failed" });

export const readGuestCourse = async (store: KeyValueStore): Promise<CourseProgress[]> => {
  try {
    return courseProgressSchema.array().parse(JSON.parse((await store.getItem(COURSE_GUEST_KEY)) ?? "[]"));
  } catch {
    return [];
  }
};

const writeGuest = async (store: KeyValueStore, lessonId: string, change: (p: CourseProgress) => CourseProgress): Promise<CourseSaved> => {
  try {
    const all = await readGuestCourse(store);
    const mine = all.find((p) => p.lessonId === lessonId) ?? { lessonId, cardsDone: false, passed: [] };
    await store.setItem(COURSE_GUEST_KEY, JSON.stringify([...all.filter((p) => p.lessonId !== lessonId), change(mine)]));
    return { status: "guest" };
  } catch {
    return { status: "failed" };
  }
};

export const loadCourseProgress = (deps: CourseDeps): Promise<CourseProgress[]> =>
  deps.signedIn ? deps.api.getCourseProgress() : readGuestCourse(deps.store);

export const saveCourseCards = async (deps: CourseDeps, lessonId: string, version: number): Promise<CourseSaved> => {
  if (!deps.signedIn) return writeGuest(deps.store, lessonId, (p) => ({ ...p, cardsDone: true }));
  try {
    return { status: "saved", xp: (await deps.api.completeCourseCards(lessonId, version)).xpAwarded };
  } catch (error) {
    return failureOf(error);
  }
};

/** `passed` is only used for a guest: for an account the server grades the answers itself. */
export const saveCourseQuiz = async (deps: CourseDeps, lessonId: string, submit: CourseQuizSubmit, passed: boolean): Promise<CourseSaved> => {
  if (!deps.signedIn) {
    if (!passed) return { status: "guest" };
    return writeGuest(deps.store, lessonId, (p) => ({ ...p, passed: [...new Set([...p.passed, submit.difficulty])] }));
  }
  try {
    return { status: "saved", xp: (await deps.api.submitCourseQuiz(lessonId, submit)).xpAwarded };
  } catch (error) {
    return failureOf(error);
  }
};

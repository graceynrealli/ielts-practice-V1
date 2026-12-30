import {
  courseAwardSchema, courseProgressSchema, courseQuizResultSchema,
  type CourseAward, type CourseProgress, type CourseQuizResult, type CourseQuizSubmit,
} from "@ielts/shared";

/** Browser side of the course calls; they go through the same-origin /api/me proxy. */

export type Saved<T> = { status: "ok"; data: T } | { status: "signed-out" } | { status: "failed" }
  /** 409: the lesson changed since the page was loaded, so sending again cannot work. */
  | { status: "stale" };

const call = async <T>(path: string, parse: (data: unknown) => T, body?: unknown): Promise<Saved<T>> => {
  try {
    const res = await fetch(`/api/me/${path}`, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (res.status === 401) return { status: "signed-out" };
    if (res.status === 409) return { status: "stale" };
    return res.ok ? { status: "ok", data: parse(await res.json()) } : { status: "failed" };
  } catch {
    return { status: "failed" };
  }
};

export const loadCourseProgress = (): Promise<Saved<CourseProgress[]>> => call("course", (d) => courseProgressSchema.array().parse(d));

export const saveCourseCards = (lessonId: string, version: number): Promise<Saved<CourseAward>> =>
  call(`course/${encodeURIComponent(lessonId)}/cards`, (d) => courseAwardSchema.parse(d), { version });

export const saveCourseQuiz = (lessonId: string, submit: CourseQuizSubmit): Promise<Saved<CourseQuizResult>> =>
  call(`course/${encodeURIComponent(lessonId)}/quiz`, (d) => courseQuizResultSchema.parse(d), submit);

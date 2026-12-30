import { courseDeckSchema, courseDeckSummarySchema, courseLessonSchema, lessonSchema, type CourseDeck, type CourseDeckSummary, type CourseLesson, type Lesson, type Roadmap, type Track } from "@ielts/shared";
import { withDifficulty } from "./lesson-compat";

/** Server components call the API directly; the browser uses the public URL. */
export const API_URL = process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/**
 * Lessons and the roadmap change rarely, so the server keeps the answer for a minute and shares it between
 * visitors. The free API sleeps; this keeps pages fast and stops every page view from waking it.
 */
export const CONTENT_REVALIDATE_SECONDS = 60;

const getJson = async (path: string): Promise<unknown> => {
  const res = await fetch(`${API_URL}${path}`, { next: { revalidate: CONTENT_REVALIDATE_SECONDS } });
  if (!res.ok) throw new ApiError(res.status, `API ${path} responded ${res.status}`);
  return res.json();
};

export const fetchRoadmap = async (track: Track): Promise<Roadmap> => {
  const data = (await getJson(`/roadmap?track=${track}`)) as Roadmap;
  return data;
};

export const fetchLesson = async (slug: string): Promise<Lesson | null> => {
  try {
    return lessonSchema.parse(withDifficulty(await getJson(`/lessons/${encodeURIComponent(slug)}`)));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
};

/** Empty when the API cannot answer, so the CEFR tab falls back to its lessons (FEAT-031 R4). */
export const fetchCourseDecks = async (): Promise<CourseDeckSummary[]> => {
  try {
    return courseDeckSummarySchema.array().parse(await getJson("/course/decks"));
  } catch {
    return [];
  }
};

const orNull = async <T>(path: string, parse: (data: unknown) => T): Promise<T | null> => {
  try {
    return parse(await getJson(path));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
};

export const fetchCourseDeck = (id: string): Promise<CourseDeck | null> =>
  orNull(`/course/decks/${encodeURIComponent(id)}`, (data) => courseDeckSchema.parse(data));

export const fetchCourseLesson = (id: string): Promise<CourseLesson | null> =>
  orNull(`/course/lessons/${encodeURIComponent(id)}`, (data) => courseLessonSchema.parse(data));

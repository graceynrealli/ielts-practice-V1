import { lessonSchema, type Lesson, type Roadmap, type Track } from "@ielts/shared";
import { withDifficulty } from "./lesson-compat";

/** Server components call the API directly; the browser uses the public URL. */
export const API_URL = process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const getJson = async (path: string): Promise<unknown> => {
  const res = await fetch(`${API_URL}${path}`, { cache: "no-store" });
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

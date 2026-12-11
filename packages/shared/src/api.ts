import { z } from "zod";
import type { Level } from "./lesson";
import type { Track } from "./index";

export const MAX_SCORE = 100;

export const googleLoginSchema = z.object({ idToken: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });

export const progressStatusSchema = z.enum(["in_progress", "completed"]);
export type ProgressStatus = z.infer<typeof progressStatusSchema>;

export const progressUpdateSchema = z.object({
  status: progressStatusSchema,
  score: z.number().int().min(0).max(MAX_SCORE).optional(),
});
export type ProgressUpdate = z.infer<typeof progressUpdateSchema>;

export const attemptCreateSchema = z.object({
  lessonId: z.string().min(1),
  clientAttemptId: z.string().uuid().optional(),
  answers: z.record(z.string(), z.unknown()),
  score: z.number().int().min(0).max(MAX_SCORE),
});
export type AttemptCreate = z.infer<typeof attemptCreateSchema>;

export type AuthTokens = { accessToken: string; refreshToken: string; expiresIn: number };
export type ProgressEntry = { lessonId: string; status: ProgressStatus; score: number | null; updatedAt: string };
export type RoadmapLesson = { id: string; slug: string; title: string; order: number };
export type RoadmapLevel = { level: Level; lessons: RoadmapLesson[] };
export type Roadmap = { track: Track; levels: RoadmapLevel[] };



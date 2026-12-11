import { z } from "zod";
import { levelSchema, type Level } from "./lesson";
import type { Track } from "./index";

export const MAX_SCORE = 100;

export const googleLoginSchema = z.object({ idToken: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export const logoutSchema = z.object({ refreshToken: z.string().min(1) });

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

// Response schemas (FEAT-004/005/007 contracts) so clients can validate what the API returns.
export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresIn: z.number(),
});

export const progressEntrySchema = z.object({
  lessonId: z.string(),
  status: progressStatusSchema,
  score: z.number().int().min(0).max(MAX_SCORE).nullable(),
  updatedAt: z.string(),
});

export const roadmapSchema = z.object({
  track: z.enum(["ielts", "cefr", "grammar"]),
  levels: z.array(
    z.object({
      level: levelSchema,
      lessons: z.array(z.object({ id: z.string(), slug: z.string(), title: z.string(), order: z.number() })),
    }),
  ),
});

export const meSchema = z.object({ id: z.string(), email: z.string(), name: z.string() });
export type Me = z.infer<typeof meSchema>;

export const attemptSummarySchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  score: z.number().int().min(0).max(MAX_SCORE),
  createdAt: z.string(),
});
export type AttemptSummary = z.infer<typeof attemptSummarySchema>;

export const statsSchema = z.object({
  currentStreakDays: z.number().int().min(0),
  longestStreakDays: z.number().int().min(0),
  completedLessons: z.number().int().min(0),
  attemptsCount: z.number().int().min(0),
});
export type Stats = z.infer<typeof statsSchema>;

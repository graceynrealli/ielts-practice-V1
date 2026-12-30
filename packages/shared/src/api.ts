import { z } from "zod";
import { levelSchema, type Level } from "./lesson";
import { difficultySchema, levelStateSchema, type Difficulty, type LevelState } from "./difficulty";
import type { Track } from "./index";

export const MAX_SCORE = 100;

export const googleLoginSchema = z.object({ idToken: z.string().min(1) });
/** Admin password login. Username is a login name or an email; lower-cased by the server. */
export const passwordLoginSchema = z.object({
  username: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(200),
});
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export const logoutSchema = z.object({ refreshToken: z.string().min(1) });

export const progressStatusSchema = z.enum(["in_progress", "completed"]);
export type ProgressStatus = z.infer<typeof progressStatusSchema>;

export const progressUpdateSchema = z.object({
  status: progressStatusSchema,
  score: z.number().int().min(0).max(MAX_SCORE).optional(),
  /** Difficulty just passed; the server keeps the highest and never lowers it. */
  difficulty: difficultySchema.optional(),
  /** Guest merge (AC15, AC46): per-difficulty results, one entry per difficulty. */
  levels: z
    .array(
      z.object({
        difficulty: difficultySchema,
        status: z.enum(["attempted", "passed"]),
        score: z.number().int().min(0).max(MAX_SCORE).optional(),
      }),
    )
    .max(3)
    .optional(),
});
export type ProgressUpdate = z.infer<typeof progressUpdateSchema>;

export const attemptCreateSchema = z.object({
  lessonId: z.string().min(1),
  clientAttemptId: z.string().uuid().optional(),
  answers: z.record(z.string(), z.unknown()),
  score: z.number().int().min(0).max(MAX_SCORE),
  /** Absent = an old client: recorded as before, no XP. */
  difficulty: difficultySchema.optional(),
  /** `full` when absent; `retry` ("Làm lại câu sai") never changes a level or gives XP. */
  mode: z.enum(["full", "retry"]).optional(),
  /** An `open`-only difficulty sends score 0 but is still passed. */
  passed: z.boolean().optional(),
});
export type AttemptCreate = z.infer<typeof attemptCreateSchema>;

export type AuthTokens = { accessToken: string; refreshToken: string; expiresIn: number };
export type ProgressEntry = {
  lessonId: string;
  status: ProgressStatus;
  score: number | null;
  updatedAt: string;
  /** Highest difficulty passed; null/absent when none (or completed before FEAT-014). */
  highestDifficulty?: Difficulty | null;
  /** Difficulties with a full result; a missing difficulty means "Chưa làm". */
  levels?: LevelState[];
};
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
  highestDifficulty: difficultySchema.nullable().default(null),
  levels: z.array(levelStateSchema).default([]),
});

/** `PUT /me/progress/:id` response: the entry plus XP newly granted by this call (guest merge). */
export const progressPutResultSchema = progressEntrySchema.extend({ xpAwarded: z.number().int().min(0).default(0) });
export type ProgressPutResult = z.infer<typeof progressPutResultSchema>;

/** `POST /me/attempts` response. Old servers send only `id`. */
export const attemptCreatedSchema = z.object({
  id: z.string(),
  xpAwarded: z.number().int().min(0).default(0),
  firstPass: z.boolean().default(false),
  totalXp: z.number().int().min(0).optional(),
});
export type AttemptCreated = z.infer<typeof attemptCreatedSchema>;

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
  difficulty: difficultySchema.nullable().default(null),
  xpAwarded: z.number().int().min(0).default(0),
});
export type AttemptSummary = z.infer<typeof attemptSummarySchema>;

export const statsSchema = z.object({
  currentStreakDays: z.number().int().min(0),
  longestStreakDays: z.number().int().min(0),
  completedLessons: z.number().int().min(0),
  attemptsCount: z.number().int().min(0),
  /** Absent from an old server: clients treat XP as unknown, not 0. */
  totalXp: z.number().int().min(0).optional(),
  /** XP received per difficulty; not capped at 1000 (it is a sum). Absent from an old server. */
  xpByDifficulty: z
    .object({ easy: z.number().int().min(0), medium: z.number().int().min(0), hard: z.number().int().min(0) })
    .optional(),
  /** XP from games, part of totalXp (FEAT-032). Absent from an older server. */
  gameXp: z.number().int().min(0).optional(),
});
export type Stats = z.infer<typeof statsSchema>;

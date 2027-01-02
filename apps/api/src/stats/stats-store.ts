import type { Overview } from "@ielts/shared";

/** One attempt, light: enough for counts, streaks and "bài xong". */
export type ActivityRow = { userId: string; lessonId: string; at: Date; firstPass: boolean; difficulty: string | null };
/** An attempt with its answers, for the weak-spot tables only. */
export type AttemptAnswers = { userId: string; lessonId: string; mode: string | null; createdAt: Date; answers: Record<string, unknown> };
export type XpEvent = { userId: string; at: Date; xp: number };
export type LearnerRow = { userId: string; name: string; isAdmin: boolean };
/** When the lesson's current published version went live; attempts before it used other questions. */
export type PublishedAt = { lessonId: string; publishedAt: Date };

export type StatsData = {
  learners: LearnerRow[];
  /** Every attempt of every learner, all time. */
  activity: ActivityRow[];
  xpEvents: XpEvent[];
  /** Newest attempts with answers, from `since` (if given) and for `userId` (if given). */
  attempts: AttemptAnswers[];
  publishedAt: PublishedAt[];
  content: Overview["content"];
};

export type StatsFilter = { since: Date | null; userId: string | null };

export type StatsStore = {
  load(filter: StatsFilter): Promise<StatsData>;
};

export const STATS_STORE = Symbol("STATS_STORE");

/** Attempts with answers read at once; keeps one request small. */
export const ATTEMPTS_WITH_ANSWERS_LIMIT = 5000;

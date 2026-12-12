import type { ProgressStatus } from "@ielts/shared";

export type UserRecord = { id: string; googleSub: string; email: string; name: string };
export type ProgressRecord = { lessonId: string; status: ProgressStatus; score: number | null; updatedAt: Date };

export type AttemptRecord = { id: string; lessonId: string; score: number; createdAt: Date };
export type ListAttemptsOptions = { limit: number; lessonId?: string };
export type UserCounts = { attemptsCount: number; completedLessons: number };

export type Store = {
  upsertUserByGoogle(googleSub: string, email: string, name: string): Promise<UserRecord>;
  findUser(id: string): Promise<UserRecord | null>;
  saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  /** Marks the token revoked and returns its user id, or null if unknown, revoked or expired. */
  consumeRefreshToken(tokenHash: string, now: Date): Promise<string | null>;
  /** Marks the token revoked if it exists and is not revoked yet. Unknown tokens are a no-op. */
  revokeRefreshToken(tokenHash: string, now: Date): Promise<void>;
  listProgress(userId: string): Promise<ProgressRecord[]>;
  /** Progress only moves up: completed is kept, score = max(old, new), null new score keeps the old one. */
  upsertProgress(userId: string, lessonId: string, status: ProgressStatus, score: number | null): Promise<ProgressRecord>;
  /** Same (userId, clientAttemptId) returns the existing attempt instead of creating a duplicate. */
  createAttempt(
    userId: string,
    lessonId: string,
    answers: Record<string, unknown>,
    score: number,
    clientAttemptId?: string,
  ): Promise<{ id: string }>;
  /** Only the caller's attempts (no answers), newest first. */
  listAttempts(userId: string, options: ListAttemptsOptions): Promise<AttemptRecord[]>;
  /** Creation times of all the caller's attempts (for streaks). */
  listAttemptDates(userId: string): Promise<Date[]>;
  countUserActivity(userId: string): Promise<UserCounts>;
};

export const STORE = Symbol("STORE");

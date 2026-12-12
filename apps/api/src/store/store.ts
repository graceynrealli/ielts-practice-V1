import type { ProgressStatus } from "@ielts/shared";

export type UserRecord = { id: string; googleSub: string; email: string; name: string };
export type ProgressRecord = { lessonId: string; status: ProgressStatus; score: number | null; updatedAt: Date };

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
};

export const STORE = Symbol("STORE");

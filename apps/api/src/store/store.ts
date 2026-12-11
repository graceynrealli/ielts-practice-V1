import type { ProgressStatus } from "@ielts/shared";

export type UserRecord = { id: string; googleSub: string; email: string; name: string };
export type ProgressRecord = { lessonId: string; status: ProgressStatus; score: number | null; updatedAt: Date };

export type Store = {
  upsertUserByGoogle(googleSub: string, email: string, name: string): Promise<UserRecord>;
  findUser(id: string): Promise<UserRecord | null>;
  saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  /** Marks the token revoked and returns its user id, or null if unknown, revoked or expired. */
  consumeRefreshToken(tokenHash: string, now: Date): Promise<string | null>;
  listProgress(userId: string): Promise<ProgressRecord[]>;
  upsertProgress(userId: string, lessonId: string, status: ProgressStatus, score: number | null): Promise<ProgressRecord>;
  createAttempt(userId: string, lessonId: string, answers: Record<string, unknown>, score: number): Promise<{ id: string }>;
};

export const STORE = Symbol("STORE");

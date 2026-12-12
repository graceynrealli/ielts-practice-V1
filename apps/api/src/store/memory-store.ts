import { randomUUID } from "node:crypto";
import type { ProgressStatus } from "@ielts/shared";
import type { AttemptRecord, ListAttemptsOptions, ProgressRecord, Store, UserCounts, UserRecord } from "./store";

type TokenRow = { userId: string; expiresAt: Date; revoked: boolean };

/** In-memory Store for tests and local experiments. */
export class MemoryStore implements Store {
  readonly users = new Map<string, UserRecord>();
  readonly attempts: { id: string; userId: string; lessonId: string; score: number; createdAt: Date; clientAttemptId?: string }[] = [];
  private readonly tokens = new Map<string, TokenRow>();
  private readonly progress = new Map<string, ProgressRecord>();

  async upsertUserByGoogle(googleSub: string, email: string, name: string): Promise<UserRecord> {
    const existing = [...this.users.values()].find((u) => u.googleSub === googleSub);
    const user = { id: existing?.id ?? randomUUID(), googleSub, email, name };
    this.users.set(user.id, user);
    return user;
  }

  async findUser(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    this.tokens.set(tokenHash, { userId, expiresAt, revoked: false });
  }

  async consumeRefreshToken(tokenHash: string, now: Date): Promise<string | null> {
    const row = this.tokens.get(tokenHash);
    if (!row || row.revoked || row.expiresAt <= now) return null;
    row.revoked = true;
    return row.userId;
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    const row = this.tokens.get(tokenHash);
    if (row) row.revoked = true;
  }

  async listProgress(userId: string): Promise<ProgressRecord[]> {
    return [...this.progress.entries()].filter(([key]) => key.startsWith(`${userId}:`)).map(([, v]) => v);
  }

  async upsertProgress(userId: string, lessonId: string, status: ProgressStatus, score: number | null): Promise<ProgressRecord> {
    const old = this.progress.get(`${userId}:${lessonId}`);
    const merged: ProgressStatus = old?.status === "completed" || status === "completed" ? "completed" : "in_progress";
    const mergedScore = old?.score == null ? score : score == null ? old.score : Math.max(old.score, score);
    const record = { lessonId, status: merged, score: mergedScore, updatedAt: new Date() };
    this.progress.set(`${userId}:${lessonId}`, record);
    return record;
  }

  async createAttempt(
    userId: string,
    lessonId: string,
    _answers: Record<string, unknown>,
    score: number,
    clientAttemptId?: string,
  ): Promise<{ id: string }> {
    if (clientAttemptId) {
      const existing = this.attempts.find((a) => a.userId === userId && a.clientAttemptId === clientAttemptId);
      if (existing) return { id: existing.id };
    }
    const id = randomUUID();
    this.attempts.push({ id, userId, lessonId, score, createdAt: new Date(), clientAttemptId });
    return { id };
  }

  async listAttempts(userId: string, { limit, lessonId }: ListAttemptsOptions): Promise<AttemptRecord[]> {
    return this.attempts
      .map((a, index) => ({ a, index }))
      .filter(({ a }) => a.userId === userId && (lessonId === undefined || a.lessonId === lessonId))
      .sort((x, y) => y.a.createdAt.getTime() - x.a.createdAt.getTime() || y.index - x.index)
      .slice(0, limit)
      .map(({ a }) => ({ id: a.id, lessonId: a.lessonId, score: a.score, createdAt: a.createdAt }));
  }

  async listAttemptDates(userId: string): Promise<Date[]> {
    return this.attempts.filter((a) => a.userId === userId).map((a) => a.createdAt);
  }

  async countUserActivity(userId: string): Promise<UserCounts> {
    const completed = [...this.progress.entries()].filter(([key, v]) => key.startsWith(`${userId}:`) && v.status === "completed");
    return { attemptsCount: this.attempts.filter((a) => a.userId === userId).length, completedLessons: completed.length };
  }
}

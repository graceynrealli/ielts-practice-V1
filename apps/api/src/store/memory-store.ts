import { randomUUID } from "node:crypto";
import type { ProgressStatus } from "@ielts/shared";
import type { ProgressRecord, Store, UserRecord } from "./store";

type TokenRow = { userId: string; expiresAt: Date; revoked: boolean };

/** In-memory Store for tests and local experiments. */
export class MemoryStore implements Store {
  readonly users = new Map<string, UserRecord>();
  readonly attempts: { id: string; userId: string; lessonId: string; score: number }[] = [];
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

  async listProgress(userId: string): Promise<ProgressRecord[]> {
    return [...this.progress.entries()].filter(([key]) => key.startsWith(`${userId}:`)).map(([, v]) => v);
  }

  async upsertProgress(userId: string, lessonId: string, status: ProgressStatus, score: number | null): Promise<ProgressRecord> {
    const record = { lessonId, status, score, updatedAt: new Date() };
    this.progress.set(`${userId}:${lessonId}`, record);
    return record;
  }

  async createAttempt(userId: string, lessonId: string, _answers: Record<string, unknown>, score: number): Promise<{ id: string }> {
    const id = randomUUID();
    this.attempts.push({ id, userId, lessonId, score });
    return { id };
  }
}

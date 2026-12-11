import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { progressStatusSchema, type ProgressStatus } from "@ielts/shared";
import type { ProgressRecord, Store, UserRecord } from "./store";

@Injectable()
export class PrismaStore implements Store, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async upsertUserByGoogle(googleSub: string, email: string, name: string): Promise<UserRecord> {
    return this.db.user.upsert({
      where: { googleSub },
      update: { email, name },
      create: { googleSub, email, name },
    });
  }

  async findUser(id: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { id } });
  }

  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.db.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
  }

  async consumeRefreshToken(tokenHash: string, now: Date): Promise<string | null> {
    // One transaction so the token is claimed and read together; updateMany keeps the claim atomic.
    return this.db.$transaction(async (tx) => {
      const claimed = await tx.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });
      if (claimed.count === 0) return null;
      const row = await tx.refreshToken.findUnique({ where: { tokenHash } });
      return row?.userId ?? null;
    });
  }

  async listProgress(userId: string): Promise<ProgressRecord[]> {
    const rows = await this.db.progress.findMany({ where: { userId } });
    return rows.map((r) => ({ lessonId: r.lessonId, status: progressStatusSchema.parse(r.status), score: r.score, updatedAt: r.updatedAt }));
  }

  async upsertProgress(userId: string, lessonId: string, status: ProgressStatus, score: number | null): Promise<ProgressRecord> {
    const row = await this.db.progress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: { status, score },
      create: { userId, lessonId, status, score },
    });
    return { lessonId: row.lessonId, status, score: row.score, updatedAt: row.updatedAt };
  }

  async createAttempt(userId: string, lessonId: string, answers: Record<string, unknown>, score: number): Promise<{ id: string }> {
    const row = await this.db.attempt.create({
      data: { userId, lessonId, score, answers: answers as Prisma.InputJsonObject },
    });
    return { id: row.id };
  }
}

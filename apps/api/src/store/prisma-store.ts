import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { progressStatusSchema, type ProgressStatus } from "@ielts/shared";
import type { AttemptRecord, ListAttemptsOptions, ProgressRecord, Store, UserCounts, UserRecord } from "./store";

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

  async revokeRefreshToken(tokenHash: string, now: Date): Promise<void> {
    await this.db.refreshToken.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: now } });
  }

  async listProgress(userId: string): Promise<ProgressRecord[]> {
    const rows = await this.db.progress.findMany({ where: { userId } });
    return rows.map((r) => ({ lessonId: r.lessonId, status: progressStatusSchema.parse(r.status), score: r.score, updatedAt: r.updatedAt }));
  }

  async upsertProgress(userId: string, lessonId: string, status: ProgressStatus, score: number | null): Promise<ProgressRecord> {
    // Single atomic statement: no read-modify-write race. GREATEST ignores NULLs in Postgres.
    const rows = await this.db.$queryRaw<{ lesson_id: string; status: string; score: number | null; updated_at: Date }[]>`
      INSERT INTO "progress" ("user_id", "lesson_id", "status", "score", "updated_at")
      VALUES (${userId}, ${lessonId}, ${status}, ${score}, ${new Date()})
      ON CONFLICT ("user_id", "lesson_id") DO UPDATE SET
        "status" = CASE WHEN "progress"."status" = 'completed' OR EXCLUDED."status" = 'completed' THEN 'completed' ELSE 'in_progress' END,
        "score" = GREATEST("progress"."score", EXCLUDED."score"),
        "updated_at" = EXCLUDED."updated_at"
      RETURNING "lesson_id", "status", "score", "updated_at"`;
    const row = rows[0];
    if (!row) throw new Error("progress upsert returned no row");
    return { lessonId: row.lesson_id, status: progressStatusSchema.parse(row.status), score: row.score, updatedAt: row.updated_at };
  }

  async createAttempt(
    userId: string,
    lessonId: string,
    answers: Record<string, unknown>,
    score: number,
    clientAttemptId?: string,
  ): Promise<{ id: string }> {
    const find = async (): Promise<{ id: string } | null> =>
      clientAttemptId ? this.db.attempt.findUnique({ where: { userId_clientAttemptId: { userId, clientAttemptId } }, select: { id: true } }) : null;
    const existing = await find();
    if (existing) return existing;
    try {
      const row = await this.db.attempt.create({
        data: { userId, lessonId, score, clientAttemptId: clientAttemptId ?? null, answers: answers as Prisma.InputJsonObject },
      });
      return { id: row.id };
    } catch (error) {
      // Lost a race with a concurrent request carrying the same clientAttemptId.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const raced = await find();
        if (raced) return raced;
      }
      throw error;
    }
  }

  async listAttempts(userId: string, { limit, lessonId }: ListAttemptsOptions): Promise<AttemptRecord[]> {
    return this.db.attempt.findMany({
      where: { userId, ...(lessonId === undefined ? {} : { lessonId }) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
      select: { id: true, lessonId: true, score: true, createdAt: true },
    });
  }

  async listAttemptDates(userId: string): Promise<Date[]> {
    const rows = await this.db.attempt.findMany({ where: { userId }, select: { createdAt: true } });
    return rows.map((r) => r.createdAt);
  }

  async countUserActivity(userId: string): Promise<UserCounts> {
    const [attemptsCount, completedLessons] = await Promise.all([
      this.db.attempt.count({ where: { userId } }),
      this.db.progress.count({ where: { userId, status: "completed" } }),
    ]);
    return { attemptsCount, completedLessons };
  }
}

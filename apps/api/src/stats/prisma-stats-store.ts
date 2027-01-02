import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { ADMIN_ROLE_KEY, type Overview } from "@ielts/shared";
import { ATTEMPTS_WITH_ANSWERS_LIMIT, type StatsData, type StatsFilter, type StatsStore } from "./stats-store";

const answersOf = (value: unknown): Record<string, unknown> => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

/** Read-only queries for the admin overview (FEAT-039). Nothing here writes. */
@Injectable()
export class PrismaStatsStore implements StatsStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  onModuleDestroy(): Promise<void> {
    return this.db.$disconnect();
  }

  async load({ since, userId }: StatsFilter): Promise<StatsData> {
    const [users, activity, courseXp, gameXp, attempts, published, content] = await Promise.all([
      this.db.user.findMany({ select: { id: true, name: true, roles: { select: { role: { select: { key: true } } } } }, orderBy: { createdAt: "asc" } }),
      this.db.attempt.findMany({ select: { userId: true, lessonId: true, createdAt: true, firstPass: true, difficulty: true, xpAwarded: true } }),
      this.db.courseProgress.findMany({ where: { xpAwarded: { gt: 0 } }, select: { userId: true, passedAt: true, xpAwarded: true } }),
      this.db.gameRound.findMany({ where: { completedAt: { not: null } }, select: { userId: true, completedAt: true, xpAwarded: true, xpBonus: true } }),
      this.db.attempt.findMany({
        where: { ...(since ? { createdAt: { gte: since } } : {}), ...(userId ? { userId } : {}) },
        select: { userId: true, lessonId: true, mode: true, createdAt: true, answers: true },
        orderBy: { createdAt: "desc" },
        take: ATTEMPTS_WITH_ANSWERS_LIMIT,
      }),
      this.db.lessonVersion.findMany({ where: { status: "published", publishedAt: { not: null } }, select: { lessonId: true, publishedAt: true } }),
      this.readContent(),
    ]);

    return {
      learners: users.map((u) => ({ userId: u.id, name: u.name, isAdmin: u.roles.some((r) => r.role.key === ADMIN_ROLE_KEY) })),
      activity: activity.map((a) => ({ userId: a.userId, lessonId: a.lessonId, at: a.createdAt, firstPass: a.firstPass, difficulty: a.difficulty })),
      xpEvents: [
        ...activity.filter((a) => a.xpAwarded > 0).map((a) => ({ userId: a.userId, at: a.createdAt, xp: a.xpAwarded })),
        ...courseXp.map((c) => ({ userId: c.userId, at: c.passedAt, xp: c.xpAwarded })),
        ...gameXp.flatMap((g) => (g.completedAt && g.xpAwarded + g.xpBonus > 0 ? [{ userId: g.userId, at: g.completedAt, xp: g.xpAwarded + g.xpBonus }] : [])),
      ],
      attempts: attempts.map((a) => ({ userId: a.userId, lessonId: a.lessonId, mode: a.mode, createdAt: a.createdAt, answers: answersOf(a.answers) })),
      publishedAt: published.flatMap((p) => (p.publishedAt ? [{ lessonId: p.lessonId, publishedAt: p.publishedAt }] : [])),
      content,
    };
  }

  private async readContent(): Promise<Overview["content"]> {
    const [lessons, versions, vocab, programs, units] = await Promise.all([
      this.db.lesson.findMany({ where: { archivedAt: null }, select: { id: true, publishedNumber: true } }),
      this.db.lessonVersion.findMany({ where: { status: { in: ["draft", "in_review"] } }, select: { lessonId: true, status: true } }),
      this.db.vocabItem.groupBy({ by: ["status"], _count: { _all: true } }),
      this.db.program.findMany({ where: { status: "open", levelScaleId: { not: null } }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, levelScale: { select: { levels: { orderBy: { sortOrder: "asc" }, select: { code: true } } } } } }),
      this.db.programUnit.findMany({ where: { lessonId: { not: null }, levelCode: { not: null }, lesson: { publishedNumber: { not: null }, archivedAt: null } }, select: { programId: true, levelCode: true } }),
    ]);
    const live = new Set(lessons.map((l) => l.id));
    const statusCount = (status: string) => new Set(versions.filter((v) => v.status === status && live.has(v.lessonId)).map((v) => v.lessonId)).size;
    const vocabCount = (status: string) => vocab.find((v) => v.status === status)?._count._all ?? 0;
    const perCell = new Map<string, number>();
    for (const u of units) perCell.set(`${u.programId}:${u.levelCode}`, (perCell.get(`${u.programId}:${u.levelCode}`) ?? 0) + 1);
    return {
      lessons: { published: lessons.filter((l) => l.publishedNumber !== null).length, draft: statusCount("draft"), inReview: statusCount("in_review") },
      vocab: { published: vocabCount("published"), draft: vocabCount("draft") + vocabCount("in_review") },
      coverage: programs.map((p) => ({ programId: p.id, programName: p.name, levels: (p.levelScale?.levels ?? []).map((l) => ({ code: l.code, lessons: perCell.get(`${p.id}:${l.code}`) ?? 0 })) })),
    };
  }
}

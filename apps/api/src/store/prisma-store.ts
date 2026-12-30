import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import {
  DEFAULT_XP_CONFIG,
  DIFFICULTIES,
  difficultySchema,
  progressStatusSchema,
  xpFor,
  type Difficulty,
  type LevelState,
  type ProgressStatus,
  type XpValues,
} from "@ielts/shared";
import { highestCandidate, normalizeLevelEntries } from "./levels";
import type {
  PasswordCredentialRecord,
  AttemptCreatedRecord,
  AttemptRecord,
  CourseMode,
  CoursePass,
  ListAttemptsOptions,
  ProgressExtras,
  ProgressPutRecord,
  ProgressRecord,
  RecordAttemptInput,
  Store,
  UserCounts,
  UserRecord,
  XpConfigRecord,
  XpTotals,
} from "./store";

type Db = PrismaClient | Prisma.TransactionClient;

const toDifficulty = (value: string | null): Difficulty | null => {
  const parsed = difficultySchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

const toLevels = (rows: { difficulty: string; status: string; bestScore: number | null }[]): LevelState[] =>
  DIFFICULTIES.flatMap((difficulty) => {
    const row = rows.find((r) => r.difficulty === difficulty);
    return row ? [{ difficulty, status: row.status === "passed" ? ("passed" as const) : ("attempted" as const), bestScore: row.bestScore }] : [];
  });

const readXpConfig = async (db: Db): Promise<XpConfigRecord> => {
  const row = await db.xpConfig.findUnique({ where: { id: 1 } });
  if (!row) return { ...DEFAULT_XP_CONFIG, rowVersion: 0, updatedBy: null, updatedAt: new Date(0) };
  return { easy: row.easyXp, medium: row.mediumXp, hard: row.hardXp, rowVersion: row.rowVersion, updatedBy: row.updatedBy, updatedAt: row.updatedAt };
};

const readXpTotals = async (db: Db, userId: string): Promise<XpTotals> => {
  const rows = await db.levelProgress.groupBy({ by: ["difficulty"], where: { userId }, _sum: { xpAwarded: true } });
  const xpByDifficulty: XpValues = { easy: 0, medium: 0, hard: 0 };
  for (const row of rows) {
    const difficulty = toDifficulty(row.difficulty);
    if (difficulty) xpByDifficulty[difficulty] = row._sum.xpAwarded ?? 0;
  }
  const course = await db.courseProgress.groupBy({ by: ["mode"], where: { userId }, _sum: { xpAwarded: true } });
  for (const row of course) xpByDifficulty[toDifficulty(row.mode) ?? "easy"] += row._sum.xpAwarded ?? 0;
  const games = await db.gameRound.aggregate({ where: { userId }, _sum: { xpAwarded: true, xpBonus: true } });
  const gameXp = (games._sum.xpAwarded ?? 0) + (games._sum.xpBonus ?? 0);
  return { totalXp: xpByDifficulty.easy + xpByDifficulty.medium + xpByDifficulty.hard + gameXp, gameXp, xpByDifficulty };
};

/**
 * Raises the pair to `attempted`/`passed` and keeps the best score. The award is decided by the
 * single `UPDATE ... WHERE status <> 'passed'`: a concurrent request waits on the row, then matches
 * nothing, so XP is given exactly once per (user, lesson, difficulty) (AC42). Returns the XP given.
 */
const applyLevel = async (
  tx: Prisma.TransactionClient,
  userId: string,
  lessonId: string,
  difficulty: Difficulty,
  score: number | null,
  passed: boolean,
  config: XpValues,
  onlyIfMissing = false,
): Promise<{ xp: number; firstPass: boolean }> => {
  const now = new Date();
  if (onlyIfMissing) {
    await tx.$executeRaw`
      INSERT INTO "level_progress" ("user_id", "lesson_id", "difficulty", "status", "best_score", "xp_awarded", "updated_at")
      VALUES (${userId}, ${lessonId}, ${difficulty}, 'attempted', ${score}, 0, ${now})
      ON CONFLICT ("user_id", "lesson_id", "difficulty") DO NOTHING`;
    return { xp: 0, firstPass: false };
  }
  await tx.$executeRaw`
    INSERT INTO "level_progress" ("user_id", "lesson_id", "difficulty", "status", "best_score", "xp_awarded", "updated_at")
    VALUES (${userId}, ${lessonId}, ${difficulty}, 'attempted', ${score}, 0, ${now})
    ON CONFLICT ("user_id", "lesson_id", "difficulty") DO UPDATE SET
      "best_score" = GREATEST("level_progress"."best_score", EXCLUDED."best_score"),
      "updated_at" = EXCLUDED."updated_at"`;
  if (!passed) return { xp: 0, firstPass: false };
  const xp = xpFor(config, difficulty);
  const won = await tx.$executeRaw`
    UPDATE "level_progress" SET "status" = 'passed', "xp_awarded" = ${xp}, "passed_at" = ${now}, "updated_at" = ${now}
    WHERE "user_id" = ${userId} AND "lesson_id" = ${lessonId} AND "difficulty" = ${difficulty} AND "status" <> 'passed'`;
  return won === 1 ? { xp, firstPass: true } : { xp: 0, firstPass: false };
};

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

  async findPasswordCredential(username: string): Promise<PasswordCredentialRecord | null> {
    return this.db.passwordCredential.findUnique({ where: { username } });
  }

  async savePasswordCredential(userId: string, username: string, passwordHash: string): Promise<void> {
    const data = { username, passwordHash, failedCount: 0, lockedUntil: null };
    await this.db.passwordCredential.upsert({ where: { userId }, update: data, create: { userId, ...data } });
  }

  async addPasswordFailure(username: string, lockedUntil: (failedCount: number) => Date | null): Promise<void> {
    await this.db.$transaction(async (tx) => {
      const row = await tx.passwordCredential.update({ where: { username }, data: { failedCount: { increment: 1 } } });
      const until = lockedUntil(row.failedCount);
      if (until) await tx.passwordCredential.update({ where: { username }, data: { lockedUntil: until } });
    });
  }

  async clearPasswordFailures(username: string): Promise<void> {
    await this.db.passwordCredential.updateMany({ where: { username }, data: { failedCount: 0, lockedUntil: null } });
  }

  async ping(): Promise<void> {
    await this.db.user.count();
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
    const [rows, levelRows] = await Promise.all([
      this.db.progress.findMany({ where: { userId } }),
      this.db.levelProgress.findMany({ where: { userId } }),
    ]);
    return rows.map((r) => ({
      lessonId: r.lessonId,
      status: progressStatusSchema.parse(r.status),
      score: r.score,
      updatedAt: r.updatedAt,
      highestDifficulty: toDifficulty(r.highestDifficulty),
      levels: toLevels(levelRows.filter((l) => l.lessonId === r.lessonId)),
    }));
  }

  async upsertProgress(
    userId: string,
    lessonId: string,
    status: ProgressStatus,
    score: number | null,
    extras?: ProgressExtras,
  ): Promise<ProgressPutRecord> {
    const entries = normalizeLevelEntries(extras?.levels, extras?.availableDifficulties ?? []);
    const highest = highestCandidate(status, extras, entries);
    return this.db.$transaction(async (tx) => {
      // Single atomic statement: no read-modify-write race. GREATEST ignores NULLs in Postgres.
      // highest_difficulty only goes up: compared by position in easy < medium < hard.
      const rows = await tx.$queryRaw<
        { lesson_id: string; status: string; score: number | null; updated_at: Date; highest_difficulty: string | null }[]
      >`
        INSERT INTO "progress" ("user_id", "lesson_id", "status", "score", "highest_difficulty", "updated_at")
        VALUES (${userId}, ${lessonId}, ${status}, ${score}, ${highest}::text, ${new Date()})
        ON CONFLICT ("user_id", "lesson_id") DO UPDATE SET
          "status" = CASE WHEN "progress"."status" = 'completed' OR EXCLUDED."status" = 'completed' THEN 'completed' ELSE 'in_progress' END,
          "score" = GREATEST("progress"."score", EXCLUDED."score"),
          "highest_difficulty" = CASE
            WHEN COALESCE(array_position(ARRAY['easy', 'medium', 'hard'], EXCLUDED."highest_difficulty"), 0)
               > COALESCE(array_position(ARRAY['easy', 'medium', 'hard'], "progress"."highest_difficulty"), 0)
            THEN EXCLUDED."highest_difficulty" ELSE "progress"."highest_difficulty" END,
          "updated_at" = EXCLUDED."updated_at"
        RETURNING "lesson_id", "status", "score", "updated_at", "highest_difficulty"`;
      const row = rows[0];
      if (!row) throw new Error("progress upsert returned no row");
      let xpAwarded = 0;
      if (entries.length > 0) {
        const config = await readXpConfig(tx);
        for (const entry of entries) {
          const result = await applyLevel(tx, userId, lessonId, entry.difficulty, entry.score ?? null, entry.status === "passed", config, entry.status === "attempted");
          xpAwarded += result.xp;
        }
      }
      const levels = await tx.levelProgress.findMany({ where: { userId, lessonId } });
      return {
        lessonId: row.lesson_id,
        status: progressStatusSchema.parse(row.status),
        score: row.score,
        updatedAt: row.updated_at,
        highestDifficulty: toDifficulty(row.highest_difficulty),
        levels: toLevels(levels),
        xpAwarded,
      };
    });
  }

  async recordAttempt(input: RecordAttemptInput): Promise<AttemptCreatedRecord> {
    const { userId, lessonId, answers, score, clientAttemptId, difficulty } = input;
    const stored = async (): Promise<AttemptCreatedRecord | null> => {
      if (!clientAttemptId) return null;
      const row = await this.db.attempt.findUnique({
        where: { userId_clientAttemptId: { userId, clientAttemptId } },
        select: { id: true, xpAwarded: true, firstPass: true },
      });
      return row ? { id: row.id, xpAwarded: row.xpAwarded, firstPass: row.firstPass, totalXp: (await readXpTotals(this.db, userId)).totalXp } : null;
    };
    const existing = await stored();
    if (existing) return existing;
    const mode = input.mode ?? null;
    try {
      return await this.db.$transaction(async (tx) => {
        // The attempt goes in first: a duplicate clientAttemptId fails here and rolls everything back, so it can never award XP twice.
        const row = await tx.attempt.create({
          data: {
            userId, lessonId, score, clientAttemptId: clientAttemptId ?? null, answers: answers as Prisma.InputJsonObject,
            difficulty: difficulty ?? null, mode, passed: difficulty ? input.passed : null,
          },
        });
        let xpAwarded = 0;
        let firstPass = false;
        if (difficulty && input.levelExists && mode !== "retry") {
          const config = await readXpConfig(tx);
          ({ xp: xpAwarded, firstPass } = await applyLevel(tx, userId, lessonId, difficulty, score, input.passed, config));
          if (firstPass) await tx.attempt.update({ where: { id: row.id }, data: { xpAwarded, firstPass } });
        }
        return { id: row.id, xpAwarded, firstPass, totalXp: (await readXpTotals(tx, userId)).totalXp };
      });
    } catch (error) {
      // Lost a race with a concurrent request carrying the same clientAttemptId.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const raced = await stored();
        if (raced) return raced;
      }
      throw error;
    }
  }

  async listAttempts(userId: string, { limit, lessonId }: ListAttemptsOptions): Promise<AttemptRecord[]> {
    const rows = await this.db.attempt.findMany({
      where: { userId, ...(lessonId === undefined ? {} : { lessonId }) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
      select: { id: true, lessonId: true, score: true, createdAt: true, difficulty: true, xpAwarded: true },
    });
    return rows.map((r) => ({ ...r, difficulty: toDifficulty(r.difficulty) }));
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

  async xpTotals(userId: string): Promise<XpTotals> {
    return readXpTotals(this.db, userId);
  }

  async listCourseProgress(userId: string): Promise<CoursePass[]> {
    const rows = await this.db.courseProgress.findMany({ where: { userId }, select: { lessonId: true, mode: true, passedAt: true } });
    return rows.map((row) => ({ lessonId: row.lessonId, mode: toDifficulty(row.mode) ?? "cards", passedAt: row.passedAt }));
  }

  async awardCourse(userId: string, lessonId: string, mode: CourseMode): Promise<{ xpAwarded: number; totalXp: number }> {
    return this.db.$transaction(async (tx) => {
      const config = await readXpConfig(tx);
      const xp = config[mode === "cards" ? "easy" : mode];
      // ON CONFLICT DO NOTHING on the primary key: of two requests at once only one inserts, so XP is given once.
      const { count } = await tx.courseProgress.createMany({ data: [{ userId, lessonId, mode, xpAwarded: xp }], skipDuplicates: true });
      return { xpAwarded: count === 1 ? xp : 0, totalXp: (await readXpTotals(tx, userId)).totalXp };
    });
  }

  async getXpConfig(): Promise<XpConfigRecord> {
    return readXpConfig(this.db);
  }
}

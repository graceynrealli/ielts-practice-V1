import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaStore } from "./prisma-store";

/** Old-style attempt: no difficulty, so no level change and no XP. */
const attempt = (store: PrismaStore, userId: string, lessonId: string, answers: Record<string, unknown>, score: number, clientAttemptId?: string) =>
  store.recordAttempt({ userId, lessonId, answers, score, passed: false, levelExists: false, ...(clientAttemptId === undefined ? {} : { clientAttemptId }) });

const migrationSql = readFileSync(join(__dirname, "../../prisma/migrations/0005_difficulty_xp/migration.sql"), "utf8");
/** Statements are separated by blank lines in the migration; comment-only chunks are dropped. */
const migrationStatements = migrationSql
  .split(/\n\s*\n/)
  .map((chunk) => chunk.trim())
  .filter((chunk) => chunk.split("\n").some((line) => line.trim() !== "" && !line.trim().startsWith("--")));

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("PrismaStore (postgres)", () => {
  const store = new PrismaStore();
  const sub = `sub-${Date.now()}`;

  afterAll(async () => {
    await store.onModuleDestroy();
  });

  it("upserts users by google sub", async () => {
    const a = await store.upsertUserByGoogle(sub, "a@example.com", "A");
    const b = await store.upsertUserByGoogle(sub, "a2@example.com", "A2");
    expect(b.id).toBe(a.id);
    expect(b.email).toBe("a2@example.com");
  });

  it("adds the XP and bonus of every ván to the total, apart from the levels", async () => {
    const user = await store.upsertUserByGoogle(`${sub}-games`, "g@example.com", "G");
    const client = new PrismaClient();
    await client.gameRound.createMany({ data: [
      { userId: user.id, game: "memory", wordIds: [], seed: 1, status: "completed", xpAwarded: 4, xpBonus: 5, completedAt: new Date() },
      { userId: user.id, game: "banchu", wordIds: [], seed: 1, status: "completed", xpAwarded: 8, completedAt: new Date() },
    ] });
    await client.levelProgress.create({ data: { userId: user.id, lessonId: "l1", difficulty: "medium", status: "passed", xpAwarded: 20 } });
    const other = await store.upsertUserByGoogle(`${sub}-other`, "o@example.com", "O");
    await client.gameRound.create({ data: { userId: other.id, game: "memory", wordIds: [], seed: 1, status: "completed", xpAwarded: 3, completedAt: new Date() } });
    expect(await store.xpTotals(user.id)).toEqual({ totalXp: 37, gameXp: 17, xpByDifficulty: { easy: 0, medium: 20, hard: 0 } });
    await client.user.delete({ where: { id: other.id } });
    await client.user.delete({ where: { id: user.id } });
    await client.$disconnect();
  });

  it("consumes a refresh token exactly once and ignores expired ones", async () => {
    const user = await store.upsertUserByGoogle(sub, "a@example.com", "A");
    await store.saveRefreshToken(user.id, `hash-ok-${sub}`, new Date(Date.now() + 60_000));
    await store.saveRefreshToken(user.id, `hash-old-${sub}`, new Date(Date.now() - 60_000));
    expect(await store.consumeRefreshToken(`hash-ok-${sub}`, new Date())).toBe(user.id);
    expect(await store.consumeRefreshToken(`hash-ok-${sub}`, new Date())).toBeNull();
    expect(await store.consumeRefreshToken(`hash-old-${sub}`, new Date())).toBeNull();
  });

  it("revokes a refresh token idempotently", async () => {
    const sub = `sub-${Date.now()}-rv`;
    const user = await store.upsertUserByGoogle(sub, "rv@example.com", "Rv");
    await store.saveRefreshToken(user.id, `hash-rv-${sub}`, new Date(Date.now() + 60_000));
    await store.revokeRefreshToken(`hash-rv-${sub}`, new Date());
    await store.revokeRefreshToken(`hash-rv-${sub}`, new Date());
    await store.revokeRefreshToken(`hash-none-${sub}`, new Date());
    expect(await store.consumeRefreshToken(`hash-rv-${sub}`, new Date())).toBeNull();
  });

  it("stores progress and attempts", async () => {
    const user = await store.upsertUserByGoogle(sub, "a@example.com", "A");
    await store.upsertProgress(user.id, "a1-05-so-huu", "in_progress", null);
    await store.upsertProgress(user.id, "a1-05-so-huu", "completed", 40);
    const rows = await store.listProgress(user.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "completed", score: 40 });
    const created = await attempt(store, user.id, "a1-05-so-huu", { a: 1 }, 40);
    expect(created.id).toBeTruthy();
  });

  it("keeps progress monotonic: completed stays, score is the max, null keeps old", async () => {
    const user = await store.upsertUserByGoogle(`${sub}-mono`, "m@example.com", "M");
    const lesson = "a1-05-so-huu";
    expect(await store.upsertProgress(user.id, lesson, "in_progress", null)).toMatchObject({ status: "in_progress", score: null });
    expect(await store.upsertProgress(user.id, lesson, "in_progress", 60)).toMatchObject({ score: 60 });
    expect(await store.upsertProgress(user.id, lesson, "completed", 40)).toMatchObject({ status: "completed", score: 60 });
    expect(await store.upsertProgress(user.id, lesson, "in_progress", null)).toMatchObject({ status: "completed", score: 60 });
    expect(await store.upsertProgress(user.id, lesson, "in_progress", 90)).toMatchObject({ status: "completed", score: 90 });
    expect((await store.listProgress(user.id))[0]).toMatchObject({ status: "completed", score: 90 });
  });

  it("returns the existing attempt for a repeated clientAttemptId, per user", async () => {
    const user = await store.upsertUserByGoogle(`${sub}-cid`, "c@example.com", "C");
    const other = await store.upsertUserByGoogle(`${sub}-cid2`, "c2@example.com", "C2");
    const cid = "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c22";
    const a = await attempt(store, user.id, "a1-05-so-huu", {}, 10, cid);
    const b = await attempt(store, user.id, "a1-05-so-huu", {}, 10, cid);
    const c = await attempt(store, other.id, "a1-05-so-huu", {}, 10, cid);
    expect(b.id).toBe(a.id);
    expect(c.id).not.toBe(a.id);
    const [x, y] = await Promise.all([
      attempt(store, user.id, "a1-05-so-huu", {}, 10, "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c33"),
      attempt(store, user.id, "a1-05-so-huu", {}, 10, "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c33"),
    ]);
    expect(x.id).toBe(y.id);
  });

  it("lists attempts newest first per user, filters by lesson, counts activity", async () => {
    const mine = await store.upsertUserByGoogle(`${sub}-l1`, "l1@example.com", "L1");
    const other = await store.upsertUserByGoogle(`${sub}-l2`, "l2@example.com", "L2");
    expect(await store.listAttempts(mine.id, { limit: 20 })).toEqual([]);
    const a = await attempt(store, mine.id, "lesson-x", {}, 10);
    await new Promise((r) => setTimeout(r, 5));
    const b = await attempt(store, mine.id, "lesson-y", {}, 20);
    await attempt(store, other.id, "lesson-x", {}, 99);
    expect((await store.listAttempts(mine.id, { limit: 20 })).map((r) => r.id)).toEqual([b.id, a.id]);
    expect((await store.listAttempts(mine.id, { limit: 1 })).map((r) => r.id)).toEqual([b.id]);
    expect((await store.listAttempts(mine.id, { limit: 20, lessonId: "lesson-x" })).map((r) => r.id)).toEqual([a.id]);
    expect(await store.listAttemptDates(mine.id)).toHaveLength(2);
    await store.upsertProgress(mine.id, "lesson-x", "completed", 10);
    await store.upsertProgress(mine.id, "lesson-y", "in_progress", null);
    expect(await store.countUserActivity(mine.id)).toEqual({ attemptsCount: 2, completedLessons: 1 });
  });
});

describe.skipIf(!process.env["DATABASE_URL"])("migration 0005_difficulty_xp (postgres)", () => {
  const db = new PrismaClient();
  const tag = `mig-${Date.now()}`;

  afterAll(async () => {
    await db.user.deleteMany({ where: { googleSub: { startsWith: tag } } });
    await db.$disconnect();
  });

  const rerun = async (): Promise<void> => {
    for (const statement of migrationStatements) await db.$executeRawUnsafe(statement);
  };

  it("backfills completed lessons as passed on all three difficulties with xp 0, and nothing else", async () => {
    const done = await db.user.create({ data: { googleSub: `${tag}-a`, email: "a@example.com", name: "A" } });
    const other = await db.user.create({ data: { googleSub: `${tag}-b`, email: "b@example.com", name: "B" } });
    await db.progress.create({ data: { userId: done.id, lessonId: "l1", status: "completed", score: 80 } });
    await db.progress.create({ data: { userId: done.id, lessonId: "l2", status: "in_progress", score: 30 } });
    await db.progress.create({ data: { userId: other.id, lessonId: "l1", status: "completed", score: null } });

    await rerun();

    const rows = await db.levelProgress.findMany({ where: { userId: done.id }, orderBy: { difficulty: "asc" } });
    expect(rows.map((r) => [r.lessonId, r.difficulty, r.status, r.xpAwarded])).toEqual([
      ["l1", "easy", "passed", 0],
      ["l1", "hard", "passed", 0],
      ["l1", "medium", "passed", 0],
    ]);
    expect(await db.levelProgress.count({ where: { userId: other.id } })).toBe(3);
    expect((await db.progress.findUniqueOrThrow({ where: { userId_lessonId: { userId: done.id, lessonId: "l1" } } })).highestDifficulty).toBeNull();
  });

  it("can run again on a database with data: no duplicates, no overwritten XP", async () => {
    const user = await db.user.create({ data: { googleSub: `${tag}-c`, email: "c@example.com", name: "C" } });
    await db.progress.create({ data: { userId: user.id, lessonId: "l1", status: "completed", score: 90 } });
    await rerun();
    await db.levelProgress.update({
      where: { userId_lessonId_difficulty: { userId: user.id, lessonId: "l1", difficulty: "easy" } },
      data: { xpAwarded: 15 },
    });
    await rerun();
    expect(await db.levelProgress.count({ where: { userId: user.id } })).toBe(3);
    const easy = await db.levelProgress.findUniqueOrThrow({ where: { userId_lessonId_difficulty: { userId: user.id, lessonId: "l1", difficulty: "easy" } } });
    expect(easy.xpAwarded).toBe(15);
  });

  it("keeps a single xp_config row with the defaults and never overwrites an edited one", async () => {
    const before = await db.xpConfig.findMany();
    expect(before).toHaveLength(1);
    await db.xpConfig.update({ where: { id: 1 }, data: { easyXp: 12 } });
    try {
      await rerun();
      const after = await db.xpConfig.findUniqueOrThrow({ where: { id: 1 } });
      expect(after.easyXp).toBe(12);
      expect(after.mediumXp).toBe(before[0]?.mediumXp);
    } finally {
      await db.xpConfig.update({ where: { id: 1 }, data: { easyXp: before[0]?.easyXp ?? 10 } });
    }
  });

  it("refuses xp values outside 0..1000 and a second row", async () => {
    await expect(db.xpConfig.update({ where: { id: 1 }, data: { hardXp: 1001 } })).rejects.toThrow();
    await expect(db.xpConfig.update({ where: { id: 1 }, data: { hardXp: -1 } })).rejects.toThrow();
    await expect(db.xpConfig.create({ data: { id: 2, easyXp: 1, mediumXp: 1, hardXp: 1 } })).rejects.toThrow();
  });
});

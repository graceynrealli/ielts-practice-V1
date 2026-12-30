import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { applyDailyCap } from "@ielts/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaGamesStore } from "../prisma-games-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("duel rewards (postgres)", () => {
  let db: PrismaClient;
  let store: PrismaGamesStore;
  const userId = randomUUID();
  const since = new Date(Date.now() - 60_000);

  beforeAll(async () => {
    db = new PrismaClient();
    store = new PrismaGamesStore();
    await db.user.create({ data: { id: userId, googleSub: userId, email: `${userId}@example.com`, name: "Test" } });
  });
  afterAll(async () => {
    await db.user.delete({ where: { id: userId } });
    await db.$disconnect();
    await store.onModuleDestroy();
  });

  const match = (id: string, xpEarned: number) => ({ id, userId, game: "ghepchu-duel" as const, wordIds: [], wordsDone: xpEarned, xpEarned, reason: "finished", durationMs: 1000, completedAt: new Date() });

  it("gives XP once per match and keeps the daily cap across matches", async () => {
    const first = match(`${randomUUID()}:${userId}`, 15);
    const award = (xp: number) => (today: number) => applyDailyCap(xp, today);
    const both = await Promise.all([store.recordFinished(first, since, award(15)), store.recordFinished(first, since, award(15))]);
    expect(both).toEqual([{ xpAwarded: 15, xpToday: 15 }, { xpAwarded: 15, xpToday: 15 }]);
    expect(await store.recordFinished(match(`${randomUUID()}:${userId}`, 15), since, award(15))).toEqual({ xpAwarded: 5, xpToday: 20 });
  });

  it("counts the duels of every game under the one cap", async () => {
    const other = randomUUID();
    await db.user.create({ data: { id: other, googleSub: other, email: `${other}@example.com`, name: "Test" } });
    const award = (xp: number) => (today: number) => applyDailyCap(xp, today);
    const got: number[] = [];
    for (const game of ["ghepchu-duel", "memory-duel", "wordsearch-duel"] as const) {
      got.push((await store.recordFinished({ ...match(`${randomUUID()}:${other}`, 8), userId: other, game }, since, award(8))).xpAwarded);
    }
    expect(got).toEqual([8, 8, 4]);
    expect(await store.getRound(other, "none")).toBeNull();
    await db.user.delete({ where: { id: other } });
  });
});

import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { applyDailyCap, settleGameXp } from "@ielts/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { XpContext } from "../games-store";
import { PrismaGamesStore } from "../prisma-games-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("duel rewards (postgres)", () => {
  let db: PrismaClient;
  let store: PrismaGamesStore;
  const userId = randomUUID();
  const since = { since: new Date(Date.now() - 60_000), bonusDay: "2000-01-01" };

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
    const award = (xp: number) => ({ cappedToday }: { cappedToday: number }) => ({ xpAwarded: applyDailyCap(xp, cappedToday), xpBonus: 0, bonusInCap: false, claimsBonus: false });
    const both = await Promise.all([store.recordFinished(first, since, award(15)), store.recordFinished(first, since, award(15))]);
    expect(both).toEqual([{ xpAwarded: 15, xpBonus: 0, xpToday: 15 }, { xpAwarded: 15, xpBonus: 0, xpToday: 15 }]);
    expect(await store.recordFinished(match(`${randomUUID()}:${userId}`, 15), since, award(15))).toEqual({ xpAwarded: 5, xpBonus: 0, xpToday: 20 });
  });

  it("counts the duels of every game under the one cap", async () => {
    const other = randomUUID();
    await db.user.create({ data: { id: other, googleSub: other, email: `${other}@example.com`, name: "Test" } });
    const award = (xp: number) => ({ cappedToday }: { cappedToday: number }) => ({ xpAwarded: applyDailyCap(xp, cappedToday), xpBonus: 0, bonusInCap: false, claimsBonus: false });
    const got: number[] = [];
    for (const game of ["ghepchu-duel", "memory-duel", "wordsearch-duel"] as const) {
      got.push((await store.recordFinished({ ...match(`${randomUUID()}:${other}`, 8), userId: other, game }, since, award(8))).xpAwarded);
    }
    expect(got).toEqual([8, 8, 4]);
    expect(await store.getRound(other, "none")).toBeNull();
    await db.user.delete({ where: { id: other } });
  });

  it("gives the bonus of a day to exactly one of two ván ending together", async () => {
    const learner = randomUUID();
    await db.user.create({ data: { id: learner, googleSub: learner, email: `${learner}@example.com`, name: "Test" } });
    const grant = (context: XpContext) => settleGameXp({ earned: 3, eligible: true, dailyCap: 20, firstWin: { xp: 5, countsTowardCap: true }, ...context });
    const both = await Promise.all(["a", "b"].map((n) => store.recordFinished({ ...match(`${n}:${learner}`, 3), userId: learner }, since, grant)));
    expect(both.map((r) => r.xpBonus).sort()).toEqual([0, 5]);
    expect(await store.hasBonusOn(learner, since.bonusDay)).toBe(true);
    expect((await store.recordFinished({ ...match(`c:${learner}`, 0), userId: learner }, since, grant)).xpToday).toBe(14);
    await db.user.delete({ where: { id: learner } });
  });

  it("keeps the bonus of a solo ván and says the same when it is sent again", async () => {
    const learner = randomUUID();
    await db.user.create({ data: { id: learner, googleSub: learner, email: `${learner}@example.com`, name: "Test" } });
    const id = randomUUID();
    await store.createRound({ id, userId: learner, game: "memory", wordIds: [], seed: 1 });
    const grant = (context: XpContext) => settleGameXp({ earned: 2, eligible: true, dailyCap: 20, firstWin: { xp: 5, countsTowardCap: false }, ...context });
    const completion = { wordsDone: 6, moves: 12, durationMs: 9000, xpEarned: 2, reason: null, completedAt: new Date() };
    const first = await store.completeRound(learner, id, completion, since, grant);
    const again = await store.completeRound(learner, id, completion, since, grant);
    expect([first, again].map((r) => [r?.round.xpAwarded, r?.round.xpBonus, r?.xpToday])).toEqual([[2, 5, 2], [2, 5, 2]]);
    await db.user.delete({ where: { id: learner } });
  });
});

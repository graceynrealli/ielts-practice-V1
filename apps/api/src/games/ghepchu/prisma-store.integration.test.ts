import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaGamesStore } from "../prisma-games-store";
import { freshState } from "./state";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("Ghép chữ store (postgres)", () => {
  let db: PrismaClient;
  let store: PrismaGamesStore;
  const userId = randomUUID();
  const since = { since: new Date(0), bonusDay: "2000-01-01" };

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

  const deal = async (reviewOf: string | null = null): Promise<string> => {
    const id = randomUUID();
    await store.createRound({ id, userId, game: "ghepchu", wordIds: ["a"], seed: 1, state: freshState(1, "food", reviewOf) });
    return id;
  };

  it("spends each hint once when two requests arrive together", async () => {
    const id = await deal();
    expect((await store.hintWallet(userId)).balance).toBe(5);
    const spend = () => store.mutateRound(userId, id, since, ({ round, balance }) => ({ result: null, state: round.state, balance: balance - 1 }));
    await Promise.all([spend(), spend()]);
    expect((await store.hintWallet(userId)).balance).toBe(3);
  });
  it("keeps the best stars, learns a word once and leaves nothing when the change throws", async () => {
    const id = await deal();
    const save = (stars: number) => store.mutateRound(userId, id, since, ({ round }) => ({ result: null, state: round.state, learnedWordIds: ["a"], topicStars: { topic: "food", stars } }));
    await save(3);
    await save(1);
    expect(await store.topicStars(userId)).toEqual({ food: 3 });
    expect(await store.learnedWordIds(userId)).toEqual(["a"]);
    await expect(store.mutateRound(userId, id, since, () => { throw new Error("no"); })).rejects.toThrow("no");
    expect(await store.mutateRound("someone-else", id, since, ({ round }) => ({ result: null, state: round.state }))).toBeNull();
  });
  it("sees that a review chain was already rewarded", async () => {
    const root = randomUUID();
    const first = await deal(root);
    await store.mutateRound(userId, first, since, () => ({ result: null, state: { ...freshState(1, "food", root), reviewPaid: true } }));
    const second = await deal(root);
    const seen = await store.mutateRound(userId, second, since, ({ round, reviewRewarded }) => ({ result: reviewRewarded, state: round.state }));
    expect(seen?.result).toBe(true);
  });
  it("stores a claimed gift with its day", async () => {
    const at = new Date("2026-12-24T03:00:00Z");
    await store.claimGift(userId, (w) => ({ balance: w.balance + 1, lastGift: { at, day: 20811 } }));
    expect((await store.hintWallet(userId)).lastGift).toEqual({ at, day: 20811 });
    expect(await store.claimGift(userId, () => null)).toBeNull();
  });
});

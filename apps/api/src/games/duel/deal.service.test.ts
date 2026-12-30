import type { GameWord, VocabLevel } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import type { GameConfigService } from "../game-config.service";
import type { LessonsService } from "../../lessons/lessons.service";
import type { Store } from "../../store/store";
import { MemoryGamesStore } from "../memory-games-store";
import { DealService } from "./deal.service";

/** Distinct real-looking words: "waaa", "waab"... */
const words = (level: VocabLevel, prefix: string, count: number): GameWord[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}`, word: `${prefix}a${"abcdefghijklmnopqrst"[i]}`, meaningVi: "nghĩa", level, topic: "food" }));

/** A player's level comes from the lessons they have opened; here the lesson id is the level itself. */
const dealWith = (games: MemoryGamesStore, opened: Record<string, VocabLevel[]>) =>
  new DealService(
    games,
    { listProgress: async (userId: string) => (opened[userId] ?? []).map((level) => ({ lessonId: level })) } as unknown as Store,
    { findById: (id: string) => ({ level: id }) } as unknown as LessonsService,
    { memoryStyle: async () => "cards" } as unknown as GameConfigService,
  );

const SETTINGS = { topic: null, size: 10 } as const;
const PLAYERS = ["strong", "new"] as const;

describe("DealService", () => {
  it("deals at the level of the player who is further behind", async () => {
    const games = new MemoryGamesStore([...words("A1", "w", 12), ...words("B2", "x", 12)]);
    const deal = await dealWith(games, { strong: ["B2"] }).deal(SETTINGS, PLAYERS);
    expect(deal).toHaveLength(10);
    expect(deal.filter((p) => !p.wordId.startsWith("w"))).toEqual([]);
  });

  it("skips the words either player has met recently", async () => {
    const pool = words("A1", "w", 20);
    const games = new MemoryGamesStore(pool);
    const seenByOwner = pool.slice(0, 5).map((w) => w.id);
    const seenByGuest = pool.slice(5, 10).map((w) => w.id);
    await games.markSeen("strong", seenByOwner, new Date());
    await games.markSeen("new", seenByGuest, new Date());
    const deal = await dealWith(games, {}).deal(SETTINGS, PLAYERS);
    expect(deal.map((p) => p.wordId).sort()).toEqual(pool.slice(10).map((w) => w.id).sort());
  });
});

import { describe, expect, it } from "vitest";
import { banChuCompleteSchema, banChuResultSchema } from "./ban-chu";
import { roundResultSchema } from "./classic-api";
import { gameXpFor } from "./classic-xp";
import { duelBaseResultShape } from "./duel/api";
import { statsSchema } from "../api";
import { createApiClient } from "../client";
import { DEFAULT_GAME_XP_CONFIG, gameXpConfigAdminSchema, gameXpConfigSchema, gameXpConfigUpdateSchema, firstWinSchema, roundXp, settleGameXp, type GameXpConfig, type XpRule } from "./xp-config";
import { z } from "zod";

const defaults = DEFAULT_GAME_XP_CONFIG.games;

const withSolo = (game: keyof GameXpConfig["games"], rule: unknown): unknown => ({
  ...DEFAULT_GAME_XP_CONFIG,
  games: { ...defaults, [game]: { ...defaults[game], solo: rule } },
});

const withDuel = (rule: unknown): unknown => ({ ...DEFAULT_GAME_XP_CONFIG, games: { ...defaults, ghepchu: { ...defaults.ghepchu, duel: rule } } });

describe("default game XP config", () => {
  it("passes its own schema", () => {
    expect(gameXpConfigSchema.parse(DEFAULT_GAME_XP_CONFIG)).toEqual(DEFAULT_GAME_XP_CONFIG);
    expect(DEFAULT_GAME_XP_CONFIG.dailyCap).toBe(20);
    expect(DEFAULT_GAME_XP_CONFIG.firstWin).toEqual({ xp: 5, countsTowardCap: false });
  });

  it("pays Ghép chữ and Tìm từ the same XP as before", () => {
    for (const correct of [0, 1, 5, 8, 10, 20]) {
      const old = gameXpFor("ghepchu", { completed: true, wordsDone: correct });
      expect(roundXp(defaults.ghepchu.solo, { correct, eligible: true })).toBe(old);
      expect(roundXp(defaults.wordsearch.solo, { correct, eligible: true })).toBe(old);
    }
  });

  it("pays Lật thẻ the same XP as before from the 4 pairs a ván needs", () => {
    for (let correct = 4; correct <= 34; correct += 1) {
      expect(roundXp(defaults.memory.solo, { correct, eligible: true })).toBe(gameXpFor("memory", { completed: true, wordsDone: correct }));
    }
  });

  it("pays Bắn chữ 1 per word up to 8", () => {
    expect(roundXp(defaults.banchu.solo, { correct: 5, eligible: true })).toBe(5);
    expect(roundXp(defaults.banchu.solo, { correct: 30, eligible: false })).toBe(8);
  });
});

describe("roundXp", () => {
  it("pays floor(correct / every) * xp, never above max", () => {
    const rule: XpRule = { mode: "per_word", xp: 3, every: 4, max: 7 };
    expect(roundXp(rule, { correct: 3, eligible: true })).toBe(0);
    expect(roundXp(rule, { correct: 9, eligible: true })).toBe(6);
    expect(roundXp(rule, { correct: 12, eligible: true })).toBe(7);
  });

  it("pays per_round only for an eligible ván", () => {
    const rule: XpRule = { mode: "per_round", xp: 9 };
    expect(roundXp(rule, { correct: 6, eligible: true })).toBe(9);
    expect(roundXp(rule, { correct: 6, eligible: false })).toBe(0);
  });

  it("pays Lật thẻ per_level for every board cleared, not the one in progress", () => {
    const rule: XpRule = { mode: "per_level", boards: [1, 2, 4, 8, 16] };
    expect(roundXp(rule, { correct: 3, eligible: true })).toBe(0);
    expect(roundXp(rule, { correct: 10, eligible: true })).toBe(3);
    expect(roundXp(rule, { correct: 17, eligible: true })).toBe(3);
    expect(roundXp(rule, { correct: 34, eligible: true })).toBe(31);
  });

  it("pays Tìm từ per_level for the level of an eligible ván", () => {
    const rule: XpRule = { mode: "per_level", levels: { easy: 2, mid: 5, hard: 9 } };
    expect(roundXp(rule, { correct: 6, eligible: true, level: "mid" })).toBe(5);
    expect(roundXp(rule, { correct: 6, eligible: true })).toBe(2);
    expect(roundXp(rule, { correct: 6, eligible: false, level: "hard" })).toBe(0);
  });
});

describe("game XP config schema", () => {
  const perWord = { mode: "per_word", xp: 1, every: 1, max: null };

  it.each([
    ["negative XP", { ...perWord, xp: -1 }],
    ["XP above 1000", { ...perWord, xp: 1001 }],
    ["a fraction", { ...perWord, xp: 1.5 }],
    ["every 0", { ...perWord, every: 0 }],
    ["max above 1000", { ...perWord, max: 1001 }],
    ["a field of another mode", { mode: "per_round", xp: 1, every: 1 }],
  ])("rejects %s", (_name, rule) => {
    expect(gameXpConfigSchema.safeParse(withSolo("ghepchu", rule)).success).toBe(false);
  });

  it("allows per_level only for memory and wordsearch solo", () => {
    const boards = { mode: "per_level", boards: [1, 1, 1, 1, 1] };
    const levels = { mode: "per_level", levels: { easy: 1, mid: 2, hard: 3 } };
    expect(gameXpConfigSchema.safeParse(withSolo("memory", boards)).success).toBe(true);
    expect(gameXpConfigSchema.safeParse(withSolo("wordsearch", levels)).success).toBe(true);
    expect(gameXpConfigSchema.safeParse(withSolo("memory", levels)).success).toBe(false);
    expect(gameXpConfigSchema.safeParse(withSolo("wordsearch", boards)).success).toBe(false);
    for (const rule of [boards, levels]) {
      expect(gameXpConfigSchema.safeParse(withSolo("ghepchu", rule)).success).toBe(false);
      expect(gameXpConfigSchema.safeParse(withSolo("banchu", rule)).success).toBe(false);
      expect(gameXpConfigSchema.safeParse(withDuel(rule)).success).toBe(false);
    }
  });

  it("needs exactly 5 boards and rejects unknown fields", () => {
    expect(gameXpConfigSchema.safeParse(withSolo("memory", { mode: "per_level", boards: [1, 2] })).success).toBe(false);
    expect(gameXpConfigSchema.safeParse({ ...DEFAULT_GAME_XP_CONFIG, extra: 1 }).success).toBe(false);
  });

  it.each([-1, 1001, 1.5])("rejects %s as cap, bonus, board XP and level XP", (bad) => {
    for (const config of [
      { ...DEFAULT_GAME_XP_CONFIG, dailyCap: bad },
      { ...DEFAULT_GAME_XP_CONFIG, firstWin: { xp: bad, countsTowardCap: false } },
      withSolo("memory", { mode: "per_level", boards: [1, 1, bad, 1, 1] }),
      withSolo("wordsearch", { mode: "per_level", levels: { easy: 1, mid: bad, hard: 1 } }),
    ]) expect(gameXpConfigSchema.safeParse(config).success).toBe(false);
    expect(firstWinSchema.safeParse({ xp: bad, claimed: false }).success).toBe(false);
  });

  it("takes a whole config and the version it was read at, nothing else", () => {
    const body = { config: DEFAULT_GAME_XP_CONFIG, rowVersion: 0 };
    expect(gameXpConfigUpdateSchema.parse(body)).toEqual(body);
    expect(gameXpConfigUpdateSchema.safeParse({ ...body, extra: 1 }).success).toBe(false);
    expect(gameXpConfigUpdateSchema.safeParse({ config: DEFAULT_GAME_XP_CONFIG }).success).toBe(false);
  });

  it("describes what the admin reads before anyone has saved", () => {
    const admin = { config: DEFAULT_GAME_XP_CONFIG, rowVersion: 0, updatedBy: null, updatedAt: null };
    expect(gameXpConfigAdminSchema.parse(admin)).toEqual(admin);
  });
});

describe("settleGameXp", () => {
  const base = { earned: 6, eligible: true, cappedToday: 0, dailyCap: 20, firstWin: { xp: 5, countsTowardCap: false }, bonusClaimed: false };

  it("pays the bonus outside the cap", () => {
    expect(settleGameXp({ ...base, cappedToday: 18 })).toEqual({
      xpAwarded: 2, xpBonus: 5, bonusInCap: false, claimsBonus: true, dailyXpToday: 20, capReached: true,
    });
  });

  it("pays the bonus inside the cap, cut to what is left", () => {
    const firstWin = { xp: 5, countsTowardCap: true };
    expect(settleGameXp({ ...base, firstWin, cappedToday: 11 })).toMatchObject({ xpAwarded: 6, xpBonus: 3, bonusInCap: true, dailyXpToday: 20 });
  });

  it("still uses up the day when the cap cuts the bonus to 0", () => {
    const firstWin = { xp: 5, countsTowardCap: true };
    expect(settleGameXp({ ...base, firstWin, cappedToday: 20 })).toMatchObject({ xpAwarded: 0, xpBonus: 0, claimsBonus: true, capReached: true });
  });

  it("awards nothing more when the cap was lowered below what was already received", () => {
    expect(settleGameXp({ ...base, cappedToday: 30, dailyCap: 10 })).toMatchObject({ xpAwarded: 0, xpBonus: 5, dailyXpToday: 10, capReached: true });
  });

  it.each([
    ["already claimed today", { bonusClaimed: true }],
    ["not eligible", { eligible: false }],
    ["set to 0", { firstWin: { xp: 0, countsTowardCap: false } }],
  ])("pays no bonus when it is %s", (_name, change) => {
    expect(settleGameXp({ ...base, ...change })).toMatchObject({ xpBonus: 0, claimsBonus: false, bonusInCap: false });
  });
});

describe("responses", () => {
  const round = { roundId: "r", completed: true, wordsDone: 5, wordsTotal: 5, xpEarned: 5, xpAwarded: 5, dailyXpToday: 5, dailyCap: 20 };
  const banChu = { roundId: "r", wordsCounted: 30, xpEarned: 30, xpAwarded: 30, xpMaxPerRound: 1000, dailyXpToday: 30, dailyCap: 100 };
  const duelResult = z.object(duelBaseResultShape);
  const duel = { winnerSeat: 0, endReason: "finished", xpAwarded: 1, dailyXpToday: 1, dailyCap: 20 };

  it("still parse without the new fields", () => {
    expect(roundResultSchema.parse(round)).toEqual(round);
    expect(duelResult.parse(duel)).toEqual(duel);
    expect(banChuResultSchema.parse({ ...banChu, xpEarned: 8, xpAwarded: 8 }).xpBonus).toBeUndefined();
  });

  it("keep the bonus and the cap flag", () => {
    const extra = { xpBonus: 5, capReached: false };
    expect(roundResultSchema.parse({ ...round, ...extra })).toMatchObject(extra);
    expect(duelResult.parse({ ...duel, ...extra })).toMatchObject(extra);
    expect(banChuResultSchema.parse({ ...banChu, ...extra })).toMatchObject(extra);
  });

  it("accept Bắn chữ XP above 8", () => {
    expect(banChuResultSchema.parse(banChu).xpAwarded).toBe(30);
  });

  it("let a new client say it can read that", () => {
    const body = { correctWordIds: [], seenWordIds: [] };
    expect(banChuCompleteSchema.parse(body).supportsConfiguredXp).toBeUndefined();
    expect(banChuCompleteSchema.parse({ ...body, supportsConfiguredXp: true }).supportsConfiguredXp).toBe(true);
  });
});

describe("game XP totals and the bonus of the day", () => {
  const stats = { currentStreakDays: 0, longestStreakDays: 0, completedLessons: 0, attemptsCount: 0, totalXp: 7 };

  it("keeps gameXp in the stats, also from a server without it", () => {
    expect(statsSchema.parse({ ...stats, gameXp: 7 }).gameXp).toBe(7);
    expect(statsSchema.parse(stats).gameXp).toBeUndefined();
  });

  it("asks for today's bonus, signed in", async () => {
    const calls: { url: string; init?: RequestInit | undefined }[] = [];
    const api = createApiClient({
      baseUrl: "http://api.test",
      fetch: async (url: string, init?: RequestInit) => {
        calls.push({ url, init });
        return new Response(JSON.stringify({ xp: 5, claimed: false }), { status: 200, headers: { "content-type": "application/json" } });
      },
      getTokens: () => ({ accessToken: "a1", refreshToken: "r1", expiresIn: 900 }),
      onTokens: () => {},
    });
    expect(await api.getFirstWin()).toEqual({ xp: 5, claimed: false });
    expect(calls[0]?.url).toBe("http://api.test/games/first-win");
    expect((calls[0]?.init?.headers as Record<string, string>)["Authorization"]).toBe("Bearer a1");
  });
});

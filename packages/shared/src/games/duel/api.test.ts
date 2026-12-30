import { describe, expect, it } from "vitest";
import { memoryDuelViewSchema, memoryFlipSchema } from "../memory/duel";
import { wordSearchClaimSchema, wordSearchDuelViewSchema } from "../wordsearch/duel";
import { duelAckSchema, duelConfigSchema, duelCreateRoomSchema, duelHandshakeSchema, duelJoinSchema, duelRoomRefSchema, supportedGames } from "./api";

const actionId = "3f1a9c2e-5b7d-4e21-9a0c-1d2e3f4a5b6c";

describe("shared duel contract", () => {
  it("takes a create body with no game as Ghép chữ, which needs a size", () => {
    expect(duelCreateRoomSchema.parse({ size: 10 })).toEqual({ size: 10 });
    expect(duelCreateRoomSchema.safeParse({}).success).toBe(false);
    expect(duelCreateRoomSchema.safeParse({ game: "ghepchu" }).success).toBe(false);
  });

  it("takes no size for another game, and ignores one that is sent", () => {
    expect(duelCreateRoomSchema.parse({ game: "memory", topic: "food" })).toEqual({ game: "memory", topic: "food" });
    expect(duelCreateRoomSchema.parse({ game: "wordsearch", size: 99 })).toEqual({ game: "wordsearch" });
    expect(duelCreateRoomSchema.safeParse({ game: "chess" }).success).toBe(false);
  });

  it("reads which games a client can show: Ghép chữ when it does not say", () => {
    expect(supportedGames(undefined)).toEqual(["ghepchu"]);
    expect(supportedGames([])).toEqual(["ghepchu"]);
    expect(supportedGames(["memory", "chess"])).toEqual(["memory"]);
    expect(duelJoinSchema.parse({ code: "K7M2QX", games: ["memory"] }).games).toEqual(["memory"]);
    expect(duelHandshakeSchema.safeParse({ ticket: "t", roomId: "r", games: Array.from({ length: 11 }, () => "x") }).success).toBe(false);
  });

  it("fills in what an older server leaves out", () => {
    expect(duelRoomRefSchema.parse({ roomId: "r", code: "c" })).toEqual({ roomId: "r", code: "c", game: "ghepchu" });
    expect(duelConfigSchema.parse({ enabled: true })).toEqual({ enabled: true, games: { ghepchu: true, memory: false, wordsearch: false } });
  });

  it("knows the new refusals", () => {
    for (const code of ["GAME_DISABLED", "NOT_YOUR_TURN", "CARD_UNAVAILABLE", "NO_WORD", "WORD_TAKEN"]) expect(duelAckSchema.safeParse({ ok: false, code }).success).toBe(true);
  });
});

const base = { version: 1, serverNow: "2026-01-01T00:00:00.000Z", you: 0, roomId: "r", code: "K7M2QX", roomStatus: "in_match", settings: { topic: null }, players: [] };
const result = { winnerSeat: null, endReason: "finished", xpAwarded: 0, dailyXpToday: 0, dailyCap: 20 };

describe("Lật thẻ contract", () => {
  it("takes a flip inside the board only", () => {
    const flip = { actionId, matchId: "m1", turn: 0, position: 15 };
    expect(memoryFlipSchema.safeParse(flip).success).toBe(true);
    expect(memoryFlipSchema.safeParse({ ...flip, position: 16 }).success).toBe(false);
    expect(memoryFlipSchema.safeParse({ ...flip, actionId: "a" }).success).toBe(false);
  });

  const match = { matchId: "m1", status: "in_progress", style: "cards", turn: 1, turnSeat: 0, phase: "turn", deadlineAt: base.serverNow, result: null };
  const view = (cards: object[]) => ({ ...base, game: "memory", match: { ...match, cards } });

  it("never lets a card that is down carry its face, nor a match name a word", () => {
    expect(memoryDuelViewSchema.safeParse(view([{ position: 0, state: "down" }, { position: 1, state: "taken", side: "word", text: "lemon", takenBy: 1 }])).success).toBe(true);
    expect(memoryDuelViewSchema.safeParse(view([{ position: 0, state: "down", text: "lemon" }])).success).toBe(false);
    expect(memoryDuelViewSchema.safeParse(view([{ position: 0, state: "up", side: "word", text: "lemon", wordId: "w1" }])).success).toBe(false);
    expect(memoryDuelViewSchema.safeParse({ ...base, game: "memory", match: { ...match, cards: [], wordId: "w1" } }).success).toBe(false);
  });

  it("carries the pairs in the result", () => {
    const over = { ...match, status: "completed", cards: [], result: { ...result, pairs: [{ word: "lemon", meaningVi: "quả chanh", takenBy: null }] } };
    expect(memoryDuelViewSchema.safeParse({ ...base, game: "memory", match: over }).success).toBe(true);
  });
});

describe("Tìm từ contract", () => {
  it("takes a claim of two cells", () => {
    const claim = { actionId, matchId: "m1", start: [0, 0], end: [8, 8] };
    expect(wordSearchClaimSchema.safeParse(claim).success).toBe(true);
    expect(wordSearchClaimSchema.safeParse({ ...claim, end: [9, 0] }).success).toBe(false);
    expect(wordSearchClaimSchema.safeParse({ ...claim, start: [0] }).success).toBe(false);
  });

  it("describes a board without examples or sound", () => {
    const match = { matchId: "m1", status: "in_progress", level: "mid", size: 9, deadlineAt: base.serverNow, cells: [["a"]], result: null };
    const view = (words: object[]) => ({ ...base, game: "wordsearch", match: { ...match, words } });
    expect(wordSearchDuelViewSchema.safeParse(view([{ index: 0, meaningVi: "chanh", length: 5, firstLetter: "l", takenBy: null }])).success).toBe(true);
    expect(wordSearchDuelViewSchema.safeParse(view([{ index: 0, meaningVi: "chanh", length: 5, takenBy: null, exampleEn: "A lemon." }])).success).toBe(false);
  });
});

import "reflect-metadata";
import {
  DEFAULT_GAME_XP_CONFIG, WORDSEARCH_DUEL_RULES as RULES, actionId, wordSearchDuelViewSchema,
  type DuelRoomRef, type DuelView, type WordSearchCell, type WordSearchDuelMatch, type WordSearchDuelView,
} from "@ielts/shared";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CMS_STORE, type CmsStore } from "../../cms/cms-store";
import { DUEL_DEALERS } from "./deals";
import {
  app, boot, clock, duels, games, http, last, login, open, see, send, setDuelEnv, startWorld, stopWorld, ticketOf, until, userIdOf,
  type Auth, type Player,
} from "./duel-test-kit";

beforeAll(setDuelEnv);
beforeEach(async () => {
  process.env["DUEL_WORDSEARCH_ENABLED"] = "true";
  await startWorld();
});
afterEach(async () => {
  await stopWorld();
  delete process.env["DUEL_WORDSEARCH_ENABLED"];
  vi.restoreAllMocks();
});

const connect = async (auth: Auth, roomId: string): Promise<Player> => {
  const socket = open({ ticket: await ticketOf(auth), roomId, games: ["wordsearch"] });
  const player: Player = { auth, socket, states: [], raw: [], replaced: false };
  socket.on("duel:state", (view: DuelView) => { player.states.push(view); player.raw.push(JSON.stringify(view)); });
  await until(() => player.states.length > 0);
  return player;
};

/** What the player was sent last, checked against the contract's strict shape. */
const viewOf = (p: Player): WordSearchDuelView => wordSearchDuelViewSchema.parse(last(p));
const matchOf = (p: Player) => viewOf(p).match!;
const stored = async (roomId: string): Promise<WordSearchDuelMatch> => (await duels.getRoom(roomId))!.match as WordSearchDuelMatch;

const started = async () => {
  const [authA, authB] = [await login("a"), await login("b")];
  const ref = (await http().post("/games/duel/rooms").set(authA).send({ game: "wordsearch" })).body as DuelRoomRef;
  expect(ref.game).toBe("wordsearch");
  expect((await http().post("/games/duel/rooms/join").set(authB).send({ code: ref.code, games: ["wordsearch"] })).status).toBe(200);
  const a = await connect(authA, ref.roomId);
  const b = await connect(authB, ref.roomId);
  expect(await send(b, "duel:ready", { ready: true })).toEqual({ ok: true });
  expect(await send(a, "duel:start")).toEqual({ ok: true });
  await see(a, (v) => v.match?.status === "countdown");
  expect(matchOf(a)).toMatchObject({ cells: [], words: [] });
  await clock.advance(RULES.countdownMs);
  for (const p of [a, b]) await see(p, (v) => v.match?.status === "in_progress");
  return { a, b, roomId: ref.roomId, words: (await stored(ref.roomId)).words };
};

const claim = (p: Player, start: WordSearchCell, end: WordSearchCell, id = actionId()) =>
  send(p, "duel:claim", { actionId: id, matchId: matchOf(p).matchId, start, end });
const taken = (p: Player) => matchOf(p).words.map((w) => w.takenBy);
const seeTaken = (p: Player, index: number) => see(p, () => taken(p)[index] !== null);

/** Every message a player got while the match ran must hide what is not claimed. */
const expectNoLeak = (p: Player): void => {
  for (const raw of p.raw) {
    const match = wordSearchDuelViewSchema.parse(JSON.parse(raw)).match;
    if (!match || match.status === "completed" || match.status === "cancelled") continue;
    expect(match.result).toBeNull();
    for (const clue of match.words.filter((w) => w.takenBy === null)) {
      expect(clue).not.toHaveProperty("start");
      expect(clue).not.toHaveProperty("end");
      if (match.level === "mid") expect(clue).not.toHaveProperty("word");
    }
    expect(raw).not.toMatch(/wordId|exampleEn|claims|dRow/);
  }
};

describe("a whole Tìm từ match", () => {
  it("pays by the configured duel rule", async () => {
    const config = { ...DEFAULT_GAME_XP_CONFIG, games: { ...DEFAULT_GAME_XP_CONFIG.games, wordsearch: { ...DEFAULT_GAME_XP_CONFIG.games.wordsearch, duel: { mode: "per_round" as const, xp: 9 } } } };
    await app.get<CmsStore>(CMS_STORE).updateGameXpConfig(0, config, "admin", { actorId: "admin", action: "game_xp.config.update", entity: "game_xp_config", entityId: "1", detail: {} });
    const { a, b, words } = await started();
    for (const [i, word] of words.entries()) {
      await clock.advance(1_000);
      expect(await claim(i % 2 ? b : a, word.start, word.end)).toEqual({ ok: true });
      for (const p of [a, b]) await seeTaken(p, i);
    }
    await clock.advance(0);
    for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed");
    expect(matchOf(a).result).toMatchObject({ xpAwarded: 9 });
    expect(matchOf(b).result).toMatchObject({ xpAwarded: 9 });
  });

  it("never sends a cap of 0", async () => {
    const config = { ...DEFAULT_GAME_XP_CONFIG, dailyCap: 0 };
    await app.get<CmsStore>(CMS_STORE).updateGameXpConfig(0, config, "admin", { actorId: "admin", action: "game_xp.config.update", entity: "game_xp_config", entityId: "1", detail: {} });
    const { a, b, words } = await started();
    for (const [i, word] of words.entries()) {
      await clock.advance(1_000);
      expect(await claim(i % 2 ? b : a, word.start, word.end)).toEqual({ ok: true });
      for (const p of [a, b]) await seeTaken(p, i);
    }
    await clock.advance(0);
    for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed");
    expect(matchOf(a).result).toMatchObject({ xpAwarded: 0, dailyXpToday: 0, dailyCap: 1 });
  });

  it("is raced on one board until every word is claimed", async () => {
    const saveMatch = vi.spyOn(duels, "saveMatch");
    const { a, b, roomId, words } = await started();
    expect(matchOf(a)).toEqual(matchOf(b));
    expect(matchOf(a)).toMatchObject({ level: "easy", size: 8, deadlineAt: new Date(clock.now() + RULES.matchMs).toISOString() });
    expect(words).toHaveLength(5);
    for (const [i, word] of words.entries()) {
      await clock.advance(1_000);
      // Three words for a, two for b; one of a's read backwards.
      const [start, end] = i === 0 ? [word.end, word.start] : [word.start, word.end];
      expect(await claim(i % 2 ? b : a, start, end)).toEqual({ ok: true });
      for (const p of [a, b]) await seeTaken(p, i);
    }
    await clock.advance(0);
    for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed");
    expect(matchOf(a).result).toMatchObject({ winnerSeat: 0, endReason: "finished", xpAwarded: 3, xpBonus: 5, dailyXpToday: 3, dailyCap: 20 });
    expect(matchOf(b).result).toMatchObject({ winnerSeat: 0, xpAwarded: 2, xpBonus: 5 });
    expect(viewOf(b).players.map((p) => p.score)).toEqual([3, 2]);
    expect(matchOf(a).result!.words.map((w) => w.takenBy)).toEqual([0, 1, 0, 1, 0]);
    expectNoLeak(a);
    expectNoLeak(b);
    const ids = (await stored(roomId)).words.map((w) => w.wordId).sort();
    for (const p of [a, b]) expect([...(await games.recentWordIds(userIdOf(p), 80))].sort()).toEqual(ids);
    expect(saveMatch).toHaveBeenCalledWith(expect.objectContaining({ game: "wordsearch", winnerSeat: 0, endReason: "finished" }));
  });

  it("keeps unclaimed words and their places from the screen at mid level (AC3)", async () => {
    const deal = DUEL_DEALERS.wordsearch.deal.bind(DUEL_DEALERS.wordsearch);
    vi.spyOn(DUEL_DEALERS.wordsearch, "deal").mockImplementation((input) => deal({ ...input, levels: ["A2", "A2"] }));
    const { a, b, words } = await started();
    expect(matchOf(a)).toMatchObject({ level: "mid", size: 9 });
    expect(await claim(a, words[0]!.start, words[0]!.end)).toEqual({ ok: true });
    await seeTaken(b, 0);
    expect(matchOf(b).words[0]).toMatchObject({ word: words[0]!.word, takenBy: 0 });
    for (const word of words.slice(1)) expect(b.raw.join()).not.toContain(word.word);
    await clock.advance(RULES.matchMs + RULES.lagMs);
    await see(b, (v) => v.match?.result);
    expect(matchOf(b).result!.words.map((w) => w.word)).toEqual(words.map((w) => w.word));
    expectNoLeak(b);
  });

  it("gives a word claimed by both at once to one of them only (AC5)", async () => {
    const { a, b, words } = await started();
    const { start, end } = words[0]!;
    const acks = await Promise.all([claim(a, start, end), claim(b, start, end)]);
    expect(acks.filter((ack) => ack.ok)).toHaveLength(1);
    expect(acks).toContainEqual({ ok: false, code: "WORD_TAKEN" });
    const winner = acks[0].ok ? 0 : 1;
    for (const p of [a, b]) {
      await seeTaken(p, 0);
      expect(taken(p)[0]).toBe(winner);
      expect(viewOf(p).players.map((x) => x.score)).toEqual(winner === 0 ? [1, 0] : [0, 1]);
    }
  });

  it("changes nothing on a wrong selection or a resend, and limits each account to two claims a second (AC4, AC7)", async () => {
    const { a, words, roomId } = await started();
    const before = (await duels.getRoom(roomId))!.version;
    const { start, end } = words[0]!;
    // A word read short of its last letter is no word.
    const short: WordSearchCell = [end[0] - Math.sign(end[0] - start[0]), end[1] - Math.sign(end[1] - start[1])];
    expect(await claim(a, start, short)).toEqual({ ok: false, code: "NO_WORD" });
    expect(await claim(a, [0, 0], [1, 2])).toEqual({ ok: false, code: "NO_WORD" });
    expect(await claim(a, start, end)).toEqual({ ok: false, code: "RATE_LIMITED" });
    expect((await duels.getRoom(roomId))!.version).toBe(before);
    expect(await send(a, "duel:claim", { matchId: "m" })).toEqual({ ok: false, code: "RATE_LIMITED" });
    await clock.advance(1_000);
    expect(await send(a, "duel:claim", { matchId: "m" })).toEqual({ ok: false, code: "INVALID" });
    await clock.advance(1_000);
    const id = actionId();
    expect(await claim(a, start, end, id)).toEqual({ ok: true });
    await seeTaken(a, 0);
    expect(await claim(a, start, end, id)).toEqual({ ok: true });
    expect(viewOf(a).players.map((p) => p.score)).toEqual([1, 0]);
  });

  it("ends when the time and its grace are over, a draw when nothing was claimed (AC6)", async () => {
    const { a, b, words } = await started();
    await clock.advance(RULES.matchMs);
    expect(matchOf(a).status).toBe("in_progress");
    await clock.advance(RULES.lagMs);
    for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed");
    expect(matchOf(a).result).toMatchObject({ winnerSeat: null, endReason: "finished", xpAwarded: 0, xpBonus: 0 });
    expect(matchOf(a).result!.words).toHaveLength(words.length);
    expect(await claim(b, words[0]!.start, words[0]!.end)).toEqual({ ok: false, code: "TOO_LATE" });
  });

  it("shows the board, the claimed words and the same deadline to who comes back (AC8)", async () => {
    const { a, b, roomId, words } = await started();
    expect(await claim(a, words[0]!.start, words[0]!.end)).toEqual({ ok: true });
    await seeTaken(a, 0);
    const before = matchOf(a);
    a.socket.close();
    await see(b, (v) => v.players[0]?.connected === false);
    await clock.advance(RULES.graceMs - 1_000);
    const back = await connect(a.auth, roomId);
    expect(matchOf(back)).toEqual(before);
    expectNoLeak(back);
  });

  it("gives the match to the one who stayed once the grace period passes", async () => {
    const { a, b, words } = await started();
    expect(await claim(a, words[0]!.start, words[0]!.end)).toEqual({ ok: true });
    a.socket.close();
    await see(b, (v) => v.players[0]?.connected === false);
    await clock.advance(RULES.graceMs);
    await see(b, (v) => v.match?.result);
    expect(matchOf(b).result).toMatchObject({ winnerSeat: 1, endReason: "disconnect_timeout", xpAwarded: 0, xpBonus: 0 });
  });

  it("scores the match when the time ends while the one who dropped is still within the grace (AC8)", async () => {
    const { a, b, roomId, words } = await started();
    expect(await claim(b, words[0]!.start, words[0]!.end)).toEqual({ ok: true });
    await seeTaken(a, 0);
    await clock.advance(RULES.matchMs - RULES.graceMs + 500);
    b.socket.close();
    await see(a, (v) => v.players[1]?.connected === false);
    // The grace ends half a second after the 120 seconds, before the late-claim second is over.
    await clock.advance(RULES.graceMs);
    expect((await stored(roomId)).status).toBe("in_progress");
    await clock.advance(RULES.lagMs - 500);
    await see(a, (v) => v.match?.result);
    expect(matchOf(a).result).toMatchObject({ winnerSeat: 1, endReason: "finished" });
  });

  it("carries on after the API restarts", async () => {
    const { a, b, roomId, words } = await started();
    expect(await claim(a, words[0]!.start, words[0]!.end)).toEqual({ ok: true });
    a.socket.close();
    b.socket.close();
    await app.close();
    await boot();
    const [again, other] = [await connect(a.auth, roomId), await connect(b.auth, roomId)];
    expect(taken(again)[0]).toBe(0);
    expect(await claim(other, words[1]!.start, words[1]!.end)).toEqual({ ok: true });
    await clock.advance(RULES.matchMs + RULES.lagMs);
    await see(again, (v) => v.match?.result);
    expect(matchOf(again).result).toMatchObject({ winnerSeat: 0, endReason: "finished", xpAwarded: 1, xpBonus: 5 });
  });

  it("deals a new board when both ask for a rematch", async () => {
    const { a, b } = await started();
    const first = matchOf(a).matchId;
    await clock.advance(RULES.matchMs + RULES.lagMs);
    for (const p of [a, b]) await see(p, (v) => v.match?.result);
    expect(await send(a, "duel:rematch")).toEqual({ ok: true });
    expect(await send(b, "duel:rematch")).toEqual({ ok: true });
    await see(a, (v) => v.match?.status === "countdown");
    expect(matchOf(a).matchId).not.toBe(first);
    expect(matchOf(a).words).toEqual([]);
  });
});

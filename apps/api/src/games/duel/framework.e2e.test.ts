import "reflect-metadata";
import { createGameRoom, type DuelGame, type DuelRoomRef } from "@ielts/shared";
import { randomUUID } from "node:crypto";
import type { Socket } from "socket.io-client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DUEL_DEALERS } from "./deals";
import {
  WORDS, clock, connect, duels, games, http, last, login, open, playWord, pool, refused, see, send, setDuelEnv, startWorld, stopWorld,
  submission, ticketOf, until, userIdOf, type Auth, type Player,
} from "./duel-test-kit";

const ALL = ["ghepchu", "memory", "wordsearch"];
const SWITCHES = ["DUEL_MEMORY_ENABLED", "DUEL_WORDSEARCH_ENABLED"];

beforeAll(setDuelEnv);

const start = async (switches = true): Promise<void> => {
  for (const name of SWITCHES) process.env[name] = String(switches);
  await startWorld();
};

beforeEach(() => start());
afterEach(async () => {
  await stopWorld();
  for (const name of SWITCHES) delete process.env[name];
  process.env["DUEL_ENABLED"] = "true";
  vi.restoreAllMocks();
});

const restart = async (switches: boolean): Promise<void> => {
  await stopWorld();
  await start(switches);
};

const create = (auth: Auth, body: object = { size: 10 }) => http().post("/games/duel/rooms").set(auth).send(body);
const join = (auth: Auth, code: string, more: object = {}) => http().post("/games/duel/rooms/join").set(auth).send({ code, ...more });

/** A room with no match, put straight into the store, so that nothing here depends on a game's own dealer or rules. */
const storedRoom = async (game: DuelGame, owner: Auth, code = "MEMMEM"): Promise<DuelRoomRef> => {
  const roomId = randomUUID();
  await duels.createRoom(createGameRoom({ game, roomId, code, settings: { topic: null }, userId: userIdOf({ auth: owner }), nickname: "Mầm 1" }, clock.now()));
  return { roomId, code, game };
};

/** Connects as a client that names the games it can show. */
const connectWith = async (auth: Auth, roomId: string, names: string[]): Promise<Player> => {
  const socket: Socket = open({ ticket: await ticketOf(auth), roomId, games: names });
  const player: Player = { auth, socket, states: [], raw: [], replaced: false };
  socket.on("duel:state", (view) => { player.states.push(view); });
  await until(() => player.states.length > 0);
  return player;
};

/** `a` owns the room and creates it as an old client does; `b` is a new one. */
const playing = async (owner: "old" | "new", guest: "old" | "new") => {
  const [authA, authB] = [await login("a"), await login("b")];
  const ref = (await create(authA, owner === "new" ? { game: "ghepchu", size: 10 } : { size: 10 })).body as DuelRoomRef;
  expect((await join(authB, ref.code, guest === "new" ? { games: ALL } : {})).status).toBe(200);
  const seat = (kind: "old" | "new", auth: Auth) => (kind === "new" ? connectWith(auth, ref.roomId, ALL) : connect(auth, ref.roomId));
  const a = await seat(owner, authA);
  const b = await seat(guest, authB);
  await send(b, "duel:ready", { ready: true });
  await send(a, "duel:start");
  await see(a, (v) => v.match?.status === "countdown");
  await clock.advance(3_000);
  for (const p of [a, b]) await see(p, (v) => v.match?.phase === "open" && v.match.puzzle);
  return { a, b, ref };
};

describe("an old client and a new one", () => {
  it.each([["old", "new"], ["new", "old"]] as const)("play a whole Ghép chữ match, owner %s and guest %s", async (owner, guest) => {
    const saveMatch = vi.spyOn(duels, "saveMatch");
    const { a, b, ref } = await playing(owner, guest);
    expect(ref.game).toBe("ghepchu");
    for (let i = 0; i < WORDS.length; i += 1) await playWord(a, b);
    await see(a, (v) => v.match?.result);
    expect(last(a)).toMatchObject({ game: "ghepchu", match: { result: { endReason: "finished", xpAwarded: WORDS.length } } });
    expect(saveMatch).toHaveBeenCalledWith(expect.objectContaining({ game: "ghepchu" }));
  });
});

describe("config and switches", () => {
  it("lists which games can be played", async () => {
    const a = await login("a");
    expect((await http().get("/games/duel/config").set(a)).body).toEqual({ enabled: true, games: { ghepchu: true, memory: true, wordsearch: true } });
    await restart(false);
    const b = await login("a");
    expect((await http().get("/games/duel/config").set(b)).body).toEqual({ enabled: true, games: { ghepchu: true, memory: false, wordsearch: false } });
  });

  it("refuses to create, join, start or replay a game that is switched off, leaving Ghép chữ alone", async () => {
    await restart(false);
    const [a, b] = [await login("a"), await login("b")];
    const off = await create(a, { game: "memory" });
    expect([off.status, off.body.code]).toEqual([409, "GAME_DISABLED"]);
    const ref = await storedRoom("memory", a);
    const refusal = await join(b, ref.code, { games: ALL });
    expect([refusal.status, refusal.body.code]).toEqual([409, "GAME_DISABLED"]);
    // Who already sits there may come back.
    expect((await join(a, ref.code, { games: ALL })).body).toEqual(ref);
    const owner = await connectWith(a, ref.roomId, ALL);
    expect(await send(owner, "duel:start")).toEqual({ ok: false, code: "GAME_DISABLED" });
    expect(await send(owner, "duel:rematch")).toEqual({ ok: false, code: "GAME_DISABLED" });
    expect((await create(b)).status).toBe(201);
  });

  it("switches everything off with DUEL_ENABLED", async () => {
    process.env["DUEL_ENABLED"] = "false";
    await restart(true);
    const a = await login("a");
    expect((await http().get("/games/duel/config").set(a)).body).toEqual({ enabled: false, games: { ghepchu: false, memory: false, wordsearch: false } });
    expect((await create(a, { game: "memory" })).status).toBe(404);
  });

  it("says there are not enough words while a dealer cannot deal", async () => {
    vi.spyOn(DUEL_DEALERS.wordsearch, "canDeal").mockReturnValue(false);
    const a = await login("a");
    const res = await create(a, { game: "wordsearch" });
    expect([res.status, res.body.code]).toEqual([409, "NOT_ENOUGH_WORDS"]);
  });

  it("creates a room of the asked game without a size", async () => {
    const canDeal = vi.spyOn(DUEL_DEALERS.memory, "canDeal").mockReturnValue(true);
    const a = await login("a");
    const ref = (await create(a, { game: "memory", topic: "food", size: 3 })).body as DuelRoomRef;
    expect(ref.game).toBe("memory");
    expect(await duels.getRoom(ref.roomId)).toMatchObject({ game: "memory", settings: { topic: "food" } });
    expect((await duels.getRoom(ref.roomId))!.settings.size).toBeUndefined();
    expect(canDeal).toHaveBeenCalledWith(pool);
  });
});

describe("a client that cannot show the room's game (AC-K4)", () => {
  it("is told there is no such room, keeps its own, takes no seat and is not counted", async () => {
    const [host, b] = [await login("host"), await login("b")];
    const ref = await storedRoom("memory", host);
    const own = (await create(b)).body as DuelRoomRef;
    for (let i = 0; i < 12; i += 1) {
      const res = await join(b, ref.code, i % 2 ? { games: ["ghepchu"] } : {});
      expect([res.status, res.body.code]).toEqual([404, "ROOM_NOT_FOUND"]);
    }
    expect((await duels.getRoom(own.roomId))!.status).toBe("waiting");
    expect((await duels.getRoom(ref.roomId))!.players[1]).toBeNull();
    expect((await join(b, ref.code, { games: ALL })).body).toEqual(ref);
  });

  it("is refused by the socket, also when the player already has a seat there", async () => {
    const host = await login("host");
    const ref = await storedRoom("memory", host);
    expect(await refused(open({ ticket: await ticketOf(host), roomId: ref.roomId }))).toBe("NOT_IN_ROOM");
    expect(await refused(open({ ticket: await ticketOf(host), roomId: ref.roomId, games: ["ghepchu"] }))).toBe("NOT_IN_ROOM");
    expect((await join(host, ref.code)).status).toBe(404);
  });

  it("is let into the game of the code by a new client, whatever screen it typed it on (AC-K5)", async () => {
    const [host, b] = [await login("host"), await login("b")];
    const ref = await storedRoom("wordsearch", host);
    expect((await join(b, ref.code, { games: ALL })).body).toEqual(ref);
  });
});

describe("one player, several games", () => {
  it("cannot open or enter a room of another game while a match runs (AC-K6)", async () => {
    vi.spyOn(DUEL_DEALERS.memory, "canDeal").mockReturnValue(true);
    const { a } = await playing("new", "new");
    const host = await login("host");
    const ref = await storedRoom("memory", host);
    expect((await create(a.auth, { game: "memory" })).body).toMatchObject({ code: "ALREADY_IN_ROOM" });
    expect((await join(a.auth, ref.code, { games: ALL })).body).toMatchObject({ code: "ALREADY_IN_ROOM" });
  });

  it("leaves the waiting room of one game on entering another (AC-K6)", async () => {
    const [host, a] = [await login("host"), await login("a")];
    const own = (await create(a)).body as DuelRoomRef;
    const ref = await storedRoom("memory", host);
    expect((await join(a, ref.code, { games: ALL })).status).toBe(200);
    expect((await duels.getRoom(own.roomId))!.status).toBe("closed");
  });

  it("keeps a block across games, and counts wrong codes together (AC-K7)", async () => {
    const [a, b] = [await login("a"), await login("b")];
    await duels.block(userIdOf({ auth: a }), userIdOf({ auth: b }));
    const ref = await storedRoom("memory", a);
    expect((await join(b, ref.code, { games: ALL })).status).toBe(404);
    for (let i = 0; i < 9; i += 1) expect((await join(b, "ZZZZZZ", i % 2 ? { games: ALL } : {})).status).toBe(404);
    expect((await join(b, ref.code, { games: ALL })).status).toBe(429);
  });

  it("shares the daily XP cap between every game's rounds (AC-K8)", async () => {
    const { a, b } = await playing("new", "new");
    const userId = userIdOf(a);
    const earlier = { userId, wordIds: [], wordsDone: 19, xpEarned: 19, reason: "finished", durationMs: 1, completedAt: new Date(clock.now()) };
    await games.recordFinished({ ...earlier, id: "m0", game: "memory-duel" }, { since: new Date(0), bonusDay: "2000-01-01" }, () => ({ xpAwarded: 19, xpBonus: 0, bonusInCap: false, claimsBonus: false }));
    for (let i = 0; i < WORDS.length; i += 1) await playWord(a, b);
    await see(a, (v) => v.match?.result);
    expect(last(a).match!.result).toMatchObject({ xpAwarded: 1, dailyXpToday: 20 });
  });

  it.each(["memory-duel", "wordsearch-duel", "ghepchu-duel"] as const)("never lets a client hand in a %s round", async (game) => {
    const a = await login("a");
    await games.recordFinished({ id: "r-duel", userId: userIdOf({ auth: a }), game, wordIds: [], wordsDone: 0, xpEarned: 0, reason: null, durationMs: 1, completedAt: new Date() }, { since: new Date(0), bonusDay: "2000-01-01" }, () => ({ xpAwarded: 0, xpBonus: 0, bonusInCap: false, claimsBonus: false }));
    const res = await http().post("/games/rounds/r-duel/complete").set(a).send({ durationMs: 60_000, tzOffsetMinutes: 420 });
    expect(res.status).toBe(404);
  });
});

describe("moves of a game", () => {
  it("are invalid in a room of another game", async () => {
    const host = await login("host");
    const ref = await storedRoom("memory", host);
    const memory = await connectWith(host, ref.roomId, ALL);
    const actionId = randomUUID();
    expect(await send(memory, "duel:submit", { actionId, matchId: "m", roundIndex: 0, letters: [] })).toEqual({ ok: false, code: "INVALID" });
    expect(await send(memory, "duel:hint", { actionId, matchId: "m", roundIndex: 0, filled: [] })).toEqual({ ok: false, code: "INVALID" });
    expect(await send(memory, "duel:claim", { actionId, matchId: "m", start: [0, 0], end: [0, 1] })).toEqual({ ok: false, code: "INVALID" });
    expect(await send(memory, "duel:flip", { actionId, matchId: "m", turn: 0, position: 16 })).toEqual({ ok: false, code: "INVALID" });
    // A good flip reaches the rules, which have no match to play it in.
    expect(await send(memory, "duel:flip", { actionId, matchId: "m", turn: 0, position: 1 })).toEqual({ ok: false, code: "WRONG_ROUND" });
  });

  it("stops more than two claims a second per account, also across a reconnect (FEAT-030 AC7)", async () => {
    const host = await login("host");
    const ref = await storedRoom("wordsearch", host);
    let player = await connectWith(host, ref.roomId, ALL);
    const claim = () => send(player, "duel:claim", { actionId: randomUUID(), matchId: "m", start: [0, 0], end: [0, 1] });
    expect(await claim()).toEqual({ ok: false, code: "WRONG_ROUND" });
    expect(await claim()).toEqual({ ok: false, code: "WRONG_ROUND" });
    expect(await claim()).toEqual({ ok: false, code: "RATE_LIMITED" });
    player = await connectWith(host, ref.roomId, ALL);
    expect(await claim()).toEqual({ ok: false, code: "RATE_LIMITED" });
    await clock.advance(1_000);
    expect(await claim()).toEqual({ ok: false, code: "WRONG_ROUND" });
  });

  it("is not confused with an old client's messages", async () => {
    const { a } = await playing("old", "old");
    expect(await send(a, "duel:flip", { actionId: randomUUID(), matchId: "m", turn: 0, position: 1 })).toEqual({ ok: false, code: "INVALID" });
    expect(await send(a, "duel:submit", submission(last(a)))).toEqual({ ok: true });
  });
});

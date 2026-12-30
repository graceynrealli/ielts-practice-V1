import "reflect-metadata";
import { actionId, memoryDuelViewSchema, type DuelRoomRef, type MemoryDuelView, type MemoryMatchView } from "@ielts/shared";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  app, boot, clock, duels, games, http, login, open, pause, pool, see, send, setDuelEnv, startWorld, stopWorld, ticketOf, until, userIdOf, type Player,
} from "./duel-test-kit";

const WORDS = ["bread", "apple", "lemon", "grape", "pizza", "candy", "mango", "olive"];
/** The kit's pool is too small for this board; the game words are swapped before each test. */
const kitPool = [...pool];

beforeAll(() => {
  setDuelEnv();
  process.env["DUEL_MEMORY_ENABLED"] = "true";
  pool.splice(0, pool.length, ...WORDS.map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${i}`, level: "A1" as const, topic: "food", pos: "n" })));
});
afterAll(() => {
  delete process.env["DUEL_MEMORY_ENABLED"];
  pool.splice(0, pool.length, ...kitPool);
});
beforeEach(startWorld);
afterEach(stopWorld);

const view = (p: Player) => p.states[p.states.length - 1] as unknown as MemoryDuelView;
const match = (p: Player): MemoryMatchView => view(p).match!;
const seen = (p: Player, test: (match: MemoryMatchView) => unknown) => see(p, (v) => v.match && test(v.match as unknown as MemoryMatchView));

/** Where each word's two cards are: only the server knows while they are down. */
const boardOf = async (roomId: string): Promise<[number, number][]> => {
  const cards = ((await duels.getRoom(roomId))!.match as unknown as { cards: { wordId: string }[] }).cards;
  return WORDS.map((_, i) => cards.flatMap((card, position) => (card.wordId === `w${i}` ? [position] : [])) as [number, number]);
};

const room = async () => {
  const [authA, authB] = [await login("a"), await login("b")];
  const ref = (await http().post("/games/duel/rooms").set(authA).send({ game: "memory" })).body as DuelRoomRef;
  expect((await http().post("/games/duel/rooms/join").set(authB).send({ code: ref.code, games: ["memory"] })).status).toBe(200);
  // `connect` of the kit names no games, which the server takes to be Ghép chữ only.
  const a = await join(authA, ref.roomId);
  const b = await join(authB, ref.roomId);
  return { a, b, roomId: ref.roomId };
};

const join = async (auth: Player["auth"], roomId: string): Promise<Player> => {
  const socket = open({ ticket: await ticketOf(auth), roomId, games: ["memory"] });
  const player: Player = { auth, socket, states: [], raw: [], replaced: false };
  socket.on("duel:state", (state) => { player.states.push(state); player.raw.push(JSON.stringify(state)); });
  await until(() => player.states.length > 0);
  return player;
};

/** Starts the match; `first` is the player whose turn it is. */
const playing = async () => {
  const { a, b, roomId } = await room();
  await send(b, "duel:ready", { ready: true });
  expect(await send(a, "duel:start")).toEqual({ ok: true });
  await seen(a, (m) => m.status === "countdown");
  await clock.advance(3_000);
  for (const p of [a, b]) await seen(p, (m) => m.status === "in_progress");
  const [first, second] = match(a).turnSeat === 0 ? [a, b] : [b, a];
  return { a, b, first, second, roomId, board: await boardOf(roomId) };
};

const flip = (p: Player, position: number, more: object = {}) =>
  send(p, "duel:flip", { actionId: actionId(), matchId: match(p).matchId, turn: match(p).turn, position, ...more });

/** `p` takes one pair; both have heard of it when this returns. */
const take = async (p: Player, other: Player, [one, two]: [number, number]) => {
  expect(await flip(p, one)).toEqual({ ok: true });
  expect(await flip(p, two)).toEqual({ ok: true });
  for (const each of [p, other]) await seen(each, (m) => m.cards[two]?.state === "taken");
};

const passTime = async (a: Player, b: Player, ms: number) => {
  const { turn } = match(a);
  await clock.advance(ms);
  for (const p of [a, b]) await seen(p, (m) => m.turn > turn || m.result);
};

describe("Lật thẻ duel over sockets", () => {
  it("plays a whole match with nothing leaked, ties at 4-4, and pays 1 XP a pair", async () => {
    const { a, b, first, second, roomId, board } = await playing();
    expect(match(a)).toEqual(match(b));
    expect(match(a).cards).toEqual(Array.from({ length: 16 }, (_, position) => ({ position, state: "down" })));

    for (let i = 0; i < 4; i += 1) await take(first, second, board[i]!);
    // A wrong pair: both see it, then it goes back and the turn passes.
    const [x, y] = [board[4]![0], board[5]![0]];
    await flip(first, x);
    await flip(first, y);
    await seen(second, (m) => m.phase === "show");
    expect(match(second).cards[x]).toMatchObject({ state: "up" });
    expect(await flip(first, board[6]![0])).toEqual({ ok: false, code: "CARD_UNAVAILABLE" });
    await passTime(a, b, 2_000);
    expect(match(a).cards[x]).toEqual({ position: x, state: "down" });
    for (let i = 4; i < 7; i += 1) await take(second, first, board[i]!);

    // Everything sent so far, while the last word was never turned.
    const untouched = WORDS[7]!;
    for (const p of [a, b]) {
      for (const message of p.raw) {
        expect(message).not.toContain(untouched);
        expect(message).not.toContain("nghĩa 7");
        expect(message).not.toMatch(/"w\d|cardId|wordId/);
        memoryDuelViewSchema.parse(JSON.parse(message));
      }
    }

    await take(second, first, board[7]!);
    await clock.advance(0);
    for (const p of [a, b]) await seen(p, (m) => m.result?.dailyCap);
    for (const p of [a, b]) {
      expect(match(p).result).toMatchObject({ winnerSeat: null, endReason: "finished", xpAwarded: 4, dailyXpToday: 4, dailyCap: 20 });
      expect(match(p).result!.pairs).toHaveLength(8);
      expect(view(p).players.map((player) => player.score)).toEqual([4, 4]);
      const id = userIdOf(p);
      expect((await games.recentWordIds(id, 80)).sort()).toEqual(pool.map((w) => w.id));
      expect(await games.learnedWordIds(id)).toEqual([]);
    }
    expect(await duels.matchPlayers(match(a).matchId)).toHaveLength(2);
    expect((await duels.getRoom(roomId))!.status).toBe("waiting");

    // Rematch deals a new board.
    const played = match(a).matchId;
    await send(a, "duel:rematch");
    await send(b, "duel:rematch");
    await seen(a, (m) => m.status === "countdown" && m.matchId !== played);
    expect(match(a).cards).toEqual([]);
  });

  it("refuses a wrong turn, a double flip and a resend without changing the board", async () => {
    const { first, second, board } = await playing();
    const [one, two] = board[0]!;
    expect(await flip(second, one)).toEqual({ ok: false, code: "NOT_YOUR_TURN" });
    const id = actionId();
    expect(await flip(first, one, { actionId: id })).toEqual({ ok: true });
    await seen(first, (m) => m.cards[one]!.state === "up");
    const version = view(first).version;
    expect(await flip(first, one, { actionId: id })).toEqual({ ok: true });
    expect(await flip(first, one)).toEqual({ ok: false, code: "CARD_UNAVAILABLE" });
    expect(await flip(first, two, { turn: 5 })).toEqual({ ok: false, code: "WRONG_ROUND" });
    expect(await flip(first, 16)).toEqual({ ok: false, code: "INVALID" });
    await pause(50);
    expect(view(first).version).toBe(version);
  });

  it("passes the turn on a timeout and cancels after 6 idle turns", async () => {
    const { a, b, first, second, board } = await playing();
    const before = match(a).turnSeat;
    await flip(first, board[0]![0]);
    await passTime(a, b, 16_000);
    expect(match(a)).toMatchObject({ turnSeat: before === 0 ? 1 : 0, phase: "turn" });
    expect(match(a).cards.every((card) => card.state === "down")).toBe(true);
    expect(await flip(first, board[0]![0], { turn: 0 })).toEqual({ ok: false, code: "TOO_LATE" });
    for (let i = 0; i < 6; i += 1) await passTime(a, b, 16_000);
    for (const p of [a, b]) await seen(p, (m) => m.result?.dailyCap);
    expect(match(second)).toMatchObject({ status: "cancelled", result: { endReason: "cancelled", winnerSeat: null, xpAwarded: 0 } });
  });

  it("gives a player who comes back the same board, turn and time, also after a restart", async () => {
    const { a, b, first, second, roomId, board } = await playing();
    await take(first, second, board[0]!);
    await flip(first, board[1]![0]);
    await seen(second, (m) => m.cards[board[1]![0]]!.state === "up");
    const before = match(second);
    second.socket.close();
    await see(first, (v) => v.players.some((p) => !p.connected && p.graceEndsAt));
    await clock.advance(5_000);
    const again = await join(second.auth, roomId);
    expect(match(again)).toEqual(before);

    for (const p of [a, b, again]) p.socket.close();
    await app.close();
    await boot();
    const after = await join(first.auth, roomId);
    expect(match(after)).toEqual(before);
  });

  it("gives the match to the one who stayed once the grace period is over", async () => {
    const { first, second, board } = await playing();
    await take(first, second, board[0]!);
    second.socket.close();
    await see(first, (v) => v.players.some((p) => !p.connected));
    await clock.advance(30_000);
    await seen(first, (m) => m.result?.dailyCap);
    expect(match(first).result).toMatchObject({ endReason: "disconnect_timeout", xpAwarded: 1 });
    expect(await games.xpToday(userIdOf(second))).toBe(0);
  });
});

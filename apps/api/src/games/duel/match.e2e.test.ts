import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  actionId, createDuelSession, type DuelReply, type DuelRoomRef, type DuelSession, type DuelSessionState, type DuelSocket, type DuelView, type GameWord,
} from "@ielts/shared";
import type { AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import request from "supertest";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../../app.module";
import { GOOGLE_VERIFIER } from "../../auth/google-verifier";
import { CMS_STORE } from "../../cms/cms-store";
import { MemoryCmsStore } from "../../cms/memory-cms-store";
import { MemoryStore } from "../../store/memory-store";
import { STORE } from "../../store/store";
import { GAMES_STORE } from "../games-store";
import { MemoryGamesStore } from "../memory-games-store";
import { DUEL_CLOCK, type DuelClock } from "./duel-clock";
import { DUEL_STORE } from "./duel-store";
import { MatchService } from "./match.service";
import { MemoryDuelStore } from "./memory-duel-store";

const WORDS = ["bread", "apple", "lemon", "grape", "pizza", "candy"];
const pool: GameWord[] = WORDS.map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${i}`, level: "A1", topic: "food", pos: "n" }));

beforeAll(() => {
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["DUEL_ENABLED"] = "true";
  process.env["WEB_ORIGIN"] = "https://web.example";
});

/** Time only moves when a test says so. */
class FakeClock implements DuelClock {
  time = Date.parse("2026-12-24T08:00:00Z");
  private timers: { at: number; run: () => Promise<void> }[] = [];

  now(): number { return this.time; }

  schedule(ms: number, run: () => Promise<void>): () => void {
    const timer = { at: this.time + ms, run };
    this.timers.push(timer);
    return () => { this.timers = this.timers.filter((t) => t !== timer); };
  }

  async advance(ms: number): Promise<void> {
    const end = this.time + ms;
    for (;;) {
      const due = this.timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      this.timers = this.timers.filter((t) => t !== due);
      this.time = due.at;
      await due.run();
    }
    this.time = end;
  }
}

type Auth = { Authorization: string };
type Player = { auth: Auth; socket: Socket; states: DuelView[]; raw: string[]; replaced: boolean };

let app: INestApplication;
let url: string;
let clock: FakeClock;
let users: MemoryStore;
let games: MemoryGamesStore;
let duels: MemoryDuelStore;
const sockets: Socket[] = [];

const boot = async (): Promise<void> => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(STORE).useValue(users)
    .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(users))
    .overrideProvider(GAMES_STORE).useValue(games)
    .overrideProvider(DUEL_STORE).useValue(duels)
    .overrideProvider(DUEL_CLOCK).useValue(clock)
    .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async (token: string) => ({ sub: token, email: `${token}@example.com`, name: `Real ${token}` }) })
    .compile();
  app = moduleRef.createNestApplication();
  await app.listen(0);
  url = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
};

beforeEach(async () => {
  clock = new FakeClock();
  users = new MemoryStore();
  games = new MemoryGamesStore(pool);
  duels = new MemoryDuelStore();
  await boot();
});
afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.close();
  await app.close();
});

const http = () => request(app.getHttpServer());
const login = async (who: string): Promise<Auth> => ({ Authorization: `Bearer ${((await http().post("/auth/google").send({ idToken: who })).body as { accessToken: string }).accessToken}` });
const ticketOf = async (auth: Auth): Promise<string> => ((await http().post("/games/duel/ticket").set(auth)).body as { ticket: string }).ticket;

const userIdOf = ({ auth }: { auth: Auth }): string =>
  (JSON.parse(Buffer.from(auth.Authorization.split(".")[1]!, "base64url").toString()) as { sub: string }).sub;

const until = async <T>(read: () => T | undefined | false): Promise<T> => {
  for (let i = 0; i < 200; i += 1) {
    const value = read();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Timed out waiting");
};

const open = (auth: { ticket: string; roomId: string }, extraHeaders: Record<string, string> = {}): Socket => {
  const socket = io(`${url}/duel`, { auth, transports: ["websocket"], reconnection: false, forceNew: true, extraHeaders });
  sockets.push(socket);
  return socket;
};

const connect = async (auth: Auth, roomId: string): Promise<Player> => {
  const socket = open({ ticket: await ticketOf(auth), roomId });
  const player: Player = { auth, socket, states: [], raw: [], replaced: false };
  socket.on("duel:state", (view: DuelView) => { player.states.push(view); player.raw.push(JSON.stringify(view)); });
  socket.on("duel:replaced", () => { player.replaced = true; });
  await until(() => player.states.length > 0);
  return player;
};

const refused = (socket: Socket): Promise<string> => new Promise((resolve) => socket.on("connect_error", (error) => resolve(error.message)));
const last = (p: Player): DuelView => p.states[p.states.length - 1]!;
const see = (p: Player, test: (view: DuelView) => unknown) => until(() => (test(last(p)) ? last(p) : undefined));
const send = (p: Player, event: string, body: object = {}): Promise<DuelReply> => p.socket.timeout(2000).emitWithAck(event, body) as Promise<DuelReply>;

const lobby = async (): Promise<{ a: Player; b: Player; roomId: string }> => {
  const [authA, authB] = [await login("a"), await login("b")];
  const ref = (await http().post("/games/duel/rooms").set(authA).send({ size: 10 })).body as DuelRoomRef;
  await http().post("/games/duel/rooms/join").set(authB).send({ code: ref.code });
  const a = await connect(authA, ref.roomId);
  const b = await connect(authB, ref.roomId);
  return { a, b, roomId: ref.roomId };
};

const started = async () => {
  const room = await lobby();
  expect(await send(room.b, "duel:ready", { ready: true })).toEqual({ ok: true });
  expect(await send(room.a, "duel:start")).toEqual({ ok: true });
  await see(room.a, (v) => v.match?.status === "countdown");
  await clock.advance(3_000);
  await see(room.a, (v) => v.match?.phase === "open" && v.match.puzzle);
  await see(room.b, (v) => v.match?.phase === "open" && v.match.puzzle);
  return room;
};

const wordOf = (view: DuelView): string => WORDS[Number(view.match!.puzzle!.meaningVi.replace("nghĩa ", ""))]!;
const submission = (view: DuelView, correct = true, id = actionId()) => {
  const word = wordOf(view);
  const letters = [...word].filter((_, i) => view.match!.puzzle!.slots[i] === null).map((c) => (correct ? c : "z"));
  return { actionId: id, matchId: view.match!.matchId, roundIndex: view.match!.roundIndex, letters };
};

/** One word, A right and B as told; leaves both on the next one (or on the result). */
const playWord = async (a: Player, b: Player, bRight = false) => {
  const index = last(a).match!.roundIndex;
  await send(a, "duel:submit", submission(last(a)));
  await send(b, "duel:submit", submission(last(b), bRight));
  await see(a, (v) => v.match?.reveal);
  await clock.advance(3_000);
  for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed" || (v.match?.roundIndex === index + 1 && v.match.phase === "open"));
};

describe("duel socket", () => {
  it("refuses a bad or reused ticket, a room you are not in, and another website", async () => {
    const [authA, authC] = [await login("a"), await login("c")];
    const ref = (await http().post("/games/duel/rooms").set(authA).send({ size: 10 })).body as DuelRoomRef;
    expect(await refused(open({ ticket: "nonsense", roomId: ref.roomId }))).toBe("UNAUTHORIZED");
    expect(await refused(open({ ticket: await ticketOf(authC), roomId: ref.roomId }))).toBe("NOT_IN_ROOM");
    expect(await refused(open({ ticket: await ticketOf(authA), roomId: ref.roomId }, { origin: "https://evil.example" }))).toBe("UNAUTHORIZED");
    const ticket = await ticketOf(authA);
    const first = open({ ticket, roomId: ref.roomId }, { origin: "https://web.example" });
    await until(() => first.connected);
    expect(await refused(open({ ticket, roomId: ref.roomId }))).toBe("UNAUTHORIZED");
  });

  it("plays a whole match: same words for both, nothing leaked while open, a winner and XP", async () => {
    const { a, b } = await started();
    expect(last(a).match!.puzzle).toEqual(last(b).match!.puzzle);
    expect(last(a).match!.total).toBe(WORDS.length);
    expect(last(a).match!.deadlineAt).toBe(last(b).match!.deadlineAt);

    for (let i = 0; i < WORDS.length; i += 1) {
      const word = wordOf(last(a));
      const before = b.raw.length;
      await send(a, "duel:submit", submission(last(a)));
      await see(b, (v) => v.players[0]!.submitted);
      // Everything B was sent since A answered, while the word was still open.
      for (const message of b.raw.slice(before)) expect(message).not.toContain(word);
      await send(b, "duel:submit", submission(last(b), i === 0));
      await see(a, (v) => v.match?.reveal?.word === word);
      await clock.advance(3_000);
      for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed" || (v.match?.roundIndex === i + 1 && v.match.phase === "open"));
    }

    const [forA, forB] = [last(a), last(b)];
    expect(forA.match!.result).toMatchObject({ winnerSeat: 0, endReason: "finished", xpAwarded: 6, dailyXpToday: 6, dailyCap: 20 });
    expect(forB.match!.result).toMatchObject({ winnerSeat: 0, xpAwarded: 1, dailyXpToday: 1 });

    // Each is known to the other by nickname only, never by the account's name or email.
    for (const [p, other] of [[a, "b"], [b, "a"]] as const) {
      expect(p.raw.join()).not.toContain(`Real ${other}`);
      expect(p.raw.join()).not.toContain(`${other}@example.com`);
    }

    // Both have met every word; each has learned only the ones they got right.
    const [idA, idB] = [userIdOf(a), userIdOf(b)];
    expect((await games.recentWordIds(idA, 80)).sort()).toEqual(pool.map((w) => w.id));
    expect((await games.recentWordIds(idB, 80)).sort()).toEqual(pool.map((w) => w.id));
    expect(await games.learnedWordIds(idA)).toHaveLength(WORDS.length);
    expect(await games.learnedWordIds(idB)).toHaveLength(1);
    expect(forA.players.map((p) => p.score)).toEqual([6, 1]);
    expect(await duels.matchPlayers(forA.match!.matchId)).toHaveLength(2);
  });

  it("counts an action once however often it is sent, and refuses a second try", async () => {
    const { a, b } = await started();
    const wrong = submission(last(a), false);
    expect(await send(a, "duel:submit", wrong)).toEqual({ ok: true });
    expect(await send(a, "duel:submit", wrong)).toEqual({ ok: true });
    expect(await send(a, "duel:submit", submission(last(a)))).toEqual({ ok: false, code: "ALREADY_SUBMITTED" });
    expect(await send(a, "duel:submit", { letters: "no" })).toEqual({ ok: false, code: "INVALID" });
    await send(b, "duel:submit", submission(last(b)));
    expect((await see(a, (v) => v.match?.reveal)).players.map((p) => p.score)).toEqual([0, 1]);
  });

  it("gives a player who comes back the current state", async () => {
    const { a, b, roomId } = await started();
    await send(a, "duel:submit", submission(last(a)));
    b.socket.close();
    await see(a, (v) => v.players[1]!.connected === false && v.players[1]!.graceEndsAt);
    await clock.advance(1_000);
    const again = await connect(b.auth, roomId);
    expect(last(again).match).toMatchObject({ status: "in_progress" });
    expect(last(again).version).toBeGreaterThan(last(b).version);
  });

  it("gives the win to the one who stayed once the grace period is over, with no XP for the other", async () => {
    const { a, b } = await started();
    await playWord(a, b, true);
    b.socket.close();
    await see(a, (v) => v.players[1]!.connected === false);
    await clock.advance(30_000);
    const view = await see(a, (v) => v.match?.result);
    expect(view.match!.result).toMatchObject({ winnerSeat: 0, endReason: "disconnect_timeout", xpAwarded: 1 });
    expect(await games.xpToday((await duels.getRoom(view.roomId))!.match!.players[1].userId)).toBe(0);
  });

  it("shares the daily XP cap with the other games", async () => {
    const { a, b, roomId } = await started();
    const [playerA] = (await duels.getRoom(roomId))!.match!.players;
    games.giveXp(playerA.userId, 19, new Date(clock.now()));
    for (let i = 0; i < WORDS.length; i += 1) await playWord(a, b);
    expect(last(a).match!.result).toMatchObject({ xpAwarded: 1, dailyXpToday: 20 });
  });

  it("starts again when both ask", async () => {
    const { a, b } = await started();
    for (let i = 0; i < WORDS.length; i += 1) await playWord(a, b);
    const first = last(a).match!.matchId;
    await send(a, "duel:rematch");
    await send(b, "duel:rematch");
    await see(a, (v) => v.match?.status === "countdown" && v.match.matchId !== first);
  });

  it("ends the match for the other when someone leaves", async () => {
    const { a, b } = await started();
    await send(b, "duel:submit", submission(last(b)));
    expect(await send(b, "duel:leave")).toEqual({ ok: true });
    expect((await see(a, (v) => v.match?.result)).match!.result).toMatchObject({ winnerSeat: 0, endReason: "left" });
  });

  it("does not start a rematch once one of them has blocked the other", async () => {
    const { a, b } = await started();
    for (let i = 0; i < WORDS.length; i += 1) await playWord(a, b);
    const first = last(a).match!.matchId;
    await send(a, "duel:rematch");
    expect((await http().post("/games/duel/reports").set(a.auth).send({ matchId: first, block: true })).status).toBe(204);
    expect(await send(b, "duel:rematch")).toEqual({ ok: false, code: "NOT_READY" });
    await pause(100);
    expect(last(a).match).toMatchObject({ matchId: first, status: "completed" });
  });

  it("notices a silently lost connection well within one word", async () => {
    const auth = await login("a");
    const ref = (await http().post("/games/duel/rooms").set(auth).send({ size: 10 })).body as DuelRoomRef;
    const socket = open({ ticket: await ticketOf(auth), roomId: ref.roomId });
    const beat = await new Promise<{ pingInterval: number; pingTimeout: number }>((resolve) => socket.io.engine.on("handshake", resolve));
    expect(beat.pingInterval + beat.pingTimeout).toBeLessThanOrEqual(20_000);
  });

  it("lets a new device take over", async () => {
    const { a, roomId } = await lobby();
    const second = await connect(a.auth, roomId);
    await until(() => a.replaced && a.socket.disconnected);
    expect(last(second).players[0]!.connected).toBe(true);
  });

  it("slows down a flood of messages", async () => {
    const { b } = await lobby();
    const acks = await Promise.all(Array.from({ length: 40 }, () => send(b, "duel:ready", { ready: true })));
    expect(acks.some((ack) => !ack.ok && ack.code === "RATE_LIMITED")).toBe(true);
  });

  it("carries a match through a quick restart", async () => {
    const { a, roomId } = await started();
    await send(a, "duel:submit", submission(last(a)));
    // The server goes down with both still connected, as in a deploy.
    await app.close();
    clock.time += 5_000;
    await boot();
    const back = await connect(a.auth, roomId);
    expect(last(back).match).toMatchObject({ status: "in_progress", phase: "open", yourResult: { correct: true } });
  });

  it("cancels, with no loser, a match the server was down too long for", async () => {
    const { a, roomId } = await started();
    await send(a, "duel:submit", submission(last(a)));
    // The server goes down with both still connected, as in a deploy.
    await app.close();
    clock.time += 5 * 60_000;
    await boot();
    expect((await duels.getRoom(roomId))!.match).toMatchObject({ status: "cancelled", winnerSeat: null });
  });
});

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("duel socket when things go wrong", () => {
  it("does not leave a player marked as here when the connection drops at once", async () => {
    const auth = await login("a");
    const ref = (await http().post("/games/duel/rooms").set(auth).send({ size: 10 })).body as DuelRoomRef;
    const ticket = await ticketOf(auth);
    const read = duels.getRoom.bind(duels);
    vi.spyOn(duels, "getRoom").mockImplementation(async (id) => { await pause(30); return read(id); });
    const socket = open({ ticket, roomId: ref.roomId });
    await until(() => socket.connected);
    socket.close();
    await pause(300);
    expect((await read(ref.roomId))!.players[0]!.connected).toBe(false);
  });

  it("records a drop even when the database fails once", async () => {
    const { b, roomId } = await lobby();
    vi.spyOn(duels, "mutateRoom").mockRejectedValueOnce(new Error("down"));
    b.socket.close();
    await pause(100);
    await clock.advance(2_000);
    expect((await duels.getRoom(roomId))!.players[1]!.connected).toBe(false);
  });

  it("tries the timer again after a failure", async () => {
    const { a } = await started();
    vi.spyOn(duels, "mutateRoom").mockRejectedValueOnce(new Error("down"));
    await clock.advance(31_000);
    await clock.advance(2_000);
    await see(a, (v) => v.match?.reveal);
  });

  it("still shows the result when XP cannot be written, and gives the XP later", async () => {
    const { a, b } = await started();
    for (let i = 0; i < WORDS.length - 1; i += 1) await playWord(a, b);
    vi.spyOn(games, "recordFinished").mockRejectedValueOnce(new Error("down"));
    await playWord(a, b);
    await see(a, (v) => v.match?.result);
    await clock.advance(2_000);
    await see(a, (v) => v.match?.result?.xpAwarded === 6);
  });

  it("recovers the other rooms when one cannot be read", async () => {
    const [authA, authB] = [await login("a"), await login("b")];
    const refs: DuelRoomRef[] = [];
    for (const auth of [authA, authB]) refs.push((await http().post("/games/duel/rooms").set(auth).send({ size: 10 })).body as DuelRoomRef);
    await app.close();
    clock.time += 5_000;
    vi.spyOn(duels, "mutateRoom").mockRejectedValueOnce(new Error("down"));
    await boot();
    await clock.advance(2_000);
    for (const ref of refs) expect((await duels.getRoom(ref.roomId))!.version).toBeGreaterThan(1);
  });

  it("does not let an older state replace the timer of a newer one", async () => {
    const { roomId } = await lobby();
    const before = (await duels.getRoom(roomId))!;
    const schedule = vi.spyOn(clock, "schedule");
    app.get(MatchService).track({ ...before, version: before.version - 1 });
    expect(schedule).not.toHaveBeenCalled();
  });
});

/** The session web and app both run on, against the real gateway: each flow of the duel from the player's side. */
describe("duel flows through the shared client", () => {
  type Client = { auth: Auth; session: DuelSession; state: () => DuelSessionState; sockets: Socket[] };
  const clients: Client[] = [];
  afterEach(() => { for (const client of clients.splice(0)) client.session.stop(); });

  const client = async (auth: Auth, roomId: string): Promise<Client> => {
    let state: DuelSessionState = { status: "connecting", view: null, clockOffset: 0 };
    const opened: Socket[] = [];
    const session = createDuelSession({
      roomId,
      getTicket: async () => {
        const res = await http().post("/games/duel/ticket").set(auth);
        if (res.status >= 300) throw Object.assign(new Error("no ticket"), { status: res.status });
        return (res.body as { ticket: string }).ticket;
      },
      open: (handshake) => {
        const socket = open(handshake);
        opened.push(socket);
        return socket as unknown as DuelSocket;
      },
      onChange: (next) => { state = next; },
    });
    const made = { auth, session, state: () => state, sockets: opened };
    clients.push(made);
    session.start();
    await until(() => state.status === "online");
    return made;
  };

  /** Reconnecting waits a real second or more. */
  const eventually = (test: () => unknown) => vi.waitFor(() => expect(test()).toBeTruthy(), { timeout: 8_000, interval: 20 });
  const matchOf = (c: Client) => c.state().view?.match;
  const onWord = (c: Client, index: number) => eventually(() => c.state().status === "online" && matchOf(c)?.phase === "open" && matchOf(c)?.roundIndex === index && matchOf(c)?.puzzle);

  const room = async () => {
    const [authA, authB] = [await login("a"), await login("b")];
    const ref = (await http().post("/games/duel/rooms").set(authA).send({ size: 10 })).body as DuelRoomRef;
    await http().post("/games/duel/rooms/join").set(authB).send({ code: ref.code });
    return { a: await client(authA, ref.roomId), b: await client(authB, ref.roomId), ref };
  };

  const playing = async () => {
    const made = await room();
    expect(await made.b.session.ready(true)).toEqual({ ok: true });
    expect(await made.a.session.startMatch()).toEqual({ ok: true });
    await eventually(() => matchOf(made.a)?.status === "countdown" && matchOf(made.b)?.status === "countdown");
    await clock.advance(3_000);
    await onWord(made.a, 0);
    await onWord(made.b, 0);
    return made;
  };

  const lettersFor = (c: Client, correct: boolean): string[] => {
    const { slots, meaningVi } = matchOf(c)!.puzzle!;
    const word = WORDS[Number(meaningVi.replace("nghĩa ", ""))]!;
    return [...word].filter((_, i) => slots[i] === null).map((letter) => (correct ? letter : "z"));
  };

  /** A answers right, B wrong; both end up on the next word, or on the result. */
  const word = async (a: Client, b: Client) => {
    const index = matchOf(a)!.roundIndex;
    expect(await a.session.submit(lettersFor(a, true))).toEqual({ ok: true });
    expect(await b.session.submit(lettersFor(b, false))).toEqual({ ok: true });
    await eventually(() => matchOf(a)?.reveal && matchOf(b)?.reveal);
    await clock.advance(3_000);
    await eventually(() => [a, b].every((c) => matchOf(c)?.status === "completed" || matchOf(c)?.roundIndex === index + 1));
  };

  const drop = (c: Client) => c.sockets[c.sockets.length - 1]!.io.engine.close();

  it("plays from the waiting room to the result, with a hint, then a rematch", async () => {
    const { a, b } = await playing();
    expect(await a.session.hint(matchOf(a)!.puzzle!.slots.filter((slot) => slot === null).map(() => null))).toEqual({ ok: true });
    await eventually(() => matchOf(a)!.openedHints.length === 1);
    expect(matchOf(b)!.openedHints).toEqual([]);

    for (let i = 0; i < WORDS.length; i += 1) await word(a, b);
    await eventually(() => matchOf(a)?.result && matchOf(a)!.result!.dailyCap > 0);
    expect(matchOf(a)!.result).toMatchObject({ endReason: "finished", winnerSeat: 0, xpAwarded: WORDS.length });
    expect(matchOf(b)!.result).toMatchObject({ winnerSeat: 0, xpAwarded: 0 });

    const first = matchOf(a)!.matchId;
    expect(await a.session.rematch()).toEqual({ ok: true });
    expect(await b.session.rematch()).toEqual({ ok: true });
    await eventually(() => [a, b].every((c) => matchOf(c)?.status === "countdown" && matchOf(c)!.matchId !== first));
  }, 30_000);

  it("reconnects by itself and finds the same word", async () => {
    const { a, b } = await playing();
    await word(a, b);
    drop(b);
    await eventually(() => a.state().view!.players[1]?.connected === false);
    expect(a.state().view!.players[1]!.graceEndsAt).not.toBeNull();
    await eventually(() => b.state().status === "online" && b.sockets.length === 2);
    await eventually(() => a.state().view!.players[1]?.connected === true);
    expect(matchOf(b)).toMatchObject({ status: "in_progress", roundIndex: 1 });
  }, 20_000);

  it("gives the match to the one who stayed, and tells the late one the seat is gone", async () => {
    const { a, b, ref } = await playing();
    await word(a, b);
    b.session.stop();
    await eventually(() => a.state().view!.players[1]?.connected === false);
    await clock.advance(30_000);
    await eventually(() => matchOf(a)?.result);
    expect(matchOf(a)!.result).toMatchObject({ endReason: "disconnect_timeout", winnerSeat: 0 });
    let status = "";
    const late = createDuelSession({ roomId: ref.roomId, getTicket: () => ticketOf(b.auth), open: (handshake) => open(handshake) as unknown as DuelSocket, onChange: (s) => { status = s.status; } });
    late.start();
    await eventually(() => status === "gone");
    late.stop();
  }, 20_000);

  it("cancels, with no winner, when both stay away", async () => {
    const { a, b, ref } = await playing();
    await word(a, b);
    a.session.stop();
    b.session.stop();
    await vi.waitFor(async () => expect((await duels.getRoom(ref.roomId))!.players.every((p) => p?.connected === false)).toBe(true));
    await clock.advance(31_000);
    await vi.waitFor(async () => expect((await duels.getRoom(ref.roomId))!.match).toMatchObject({ status: "cancelled", winnerSeat: null }));
  }, 20_000);

  it("ends the match for the other when one leaves, after which the room can take someone new", async () => {
    const { a, b, ref } = await playing();
    await word(a, b);
    expect(await b.session.leave()).toEqual({ ok: true });
    expect(b.state().status).toBe("left");
    await eventually(() => matchOf(a)?.result);
    expect(matchOf(a)!.result).toMatchObject({ endReason: "left", winnerSeat: 0 });
    const c = await login("c");
    expect((await http().post("/games/duel/rooms/join").set(c).send({ code: ref.code })).status).toBeLessThan(300);
    await eventually(() => a.state().view!.match === null && a.state().view!.players.length === 2);
  }, 20_000);

  it("hands the seat to the newest device", async () => {
    const { a, ref } = await room();
    const second = await client(a.auth, ref.roomId);
    await eventually(() => a.state().status === "replaced");
    expect(second.state().status).toBe("online");
  });

  it("closes a room that nobody starts", async () => {
    const { a, b } = await room();
    await clock.advance(600_000);
    await eventually(() => a.state().view?.roomStatus === "expired" && b.state().view?.roomStatus === "expired");
  });

  it("carries on after the server restarts, both finding their way back", async () => {
    const { a, b } = await playing();
    await word(a, b);
    await app.close();
    await eventually(() => a.state().status !== "online" && b.state().status !== "online");
    await boot();
    await onWord(a, 1);
    await onWord(b, 1);
    await word(a, b);
    expect(a.state().view!.players.map((p) => p.score)).toEqual([2, 0]);
  }, 30_000);

  it("moves players over when a new instance takes over while the old one still holds their sockets", async () => {
    const { a, b } = await playing();
    await word(a, b);
    const old = app;
    // As Render deploys: the new instance starts (and recovers) before the old one is told to stop.
    await boot();
    try {
      await vi.waitFor(() => expect([a, b].map((c) => c.sockets.length)).toEqual([2, 2]), { timeout: 12_000, interval: 100 });
      await onWord(a, 1);
      await onWord(b, 1);
      await eventually(() => a.state().view!.players.every((p) => p.connected));
      await clock.advance(1_000);
      expect(matchOf(a)).toMatchObject({ status: "in_progress" });
      await word(a, b);
    } finally {
      for (const c of [a, b]) c.session.stop();
      await old.close();
    }
  }, 40_000);
});

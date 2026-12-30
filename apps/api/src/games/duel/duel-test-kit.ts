import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { actionId, type DuelReply, type DuelRoomRef, type DuelView, type GameWord } from "@ielts/shared";
import type { AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import request from "supertest";
import { expect } from "vitest";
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
import { MemoryDuelStore } from "./memory-duel-store";

/** A running API with in-memory stores, a clock the test moves, and players on real sockets. */

export const WORDS = ["bread", "apple", "lemon", "grape", "pizza", "candy"];
export const pool: GameWord[] = WORDS.map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${i}`, level: "A1", topic: "food", pos: "n" }));

export const setDuelEnv = (): void => {
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["DUEL_ENABLED"] = "true";
  process.env["WEB_ORIGIN"] = "https://web.example";
};

/** Time only moves when a test says so. */
export class FakeClock implements DuelClock {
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

export type Auth = { Authorization: string };
export type Player = { auth: Auth; socket: Socket; states: DuelView[]; raw: string[]; replaced: boolean };

export let app: INestApplication;
export let url: string;
export let clock: FakeClock;
export let users: MemoryStore;
export let games: MemoryGamesStore;
export let duels: MemoryDuelStore;
const sockets: Socket[] = [];

export const boot = async (): Promise<void> => {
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

export const startWorld = async (): Promise<void> => {
  clock = new FakeClock();
  users = new MemoryStore();
  games = new MemoryGamesStore(pool);
  duels = new MemoryDuelStore();
  await boot();
};
export const stopWorld = async (): Promise<void> => {
  for (const socket of sockets.splice(0)) socket.close();
  await app.close();
};

export const http = () => request(app.getHttpServer());
export const login = async (who: string): Promise<Auth> => ({ Authorization: `Bearer ${((await http().post("/auth/google").send({ idToken: who })).body as { accessToken: string }).accessToken}` });
export const ticketOf = async (auth: Auth): Promise<string> => ((await http().post("/games/duel/ticket").set(auth)).body as { ticket: string }).ticket;

export const userIdOf = ({ auth }: { auth: Auth }): string =>
  (JSON.parse(Buffer.from(auth.Authorization.split(".")[1]!, "base64url").toString()) as { sub: string }).sub;

export const until = async <T>(read: () => T | undefined | false): Promise<T> => {
  for (let i = 0; i < 200; i += 1) {
    const value = read();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Timed out waiting");
};

export const open = (auth: { ticket: string; roomId: string; games?: string[] }, extraHeaders: Record<string, string> = {}): Socket => {
  const socket = io(`${url}/duel`, { auth, transports: ["websocket"], reconnection: false, forceNew: true, extraHeaders });
  sockets.push(socket);
  return socket;
};

export const connect = async (auth: Auth, roomId: string): Promise<Player> => {
  const socket = open({ ticket: await ticketOf(auth), roomId });
  const player: Player = { auth, socket, states: [], raw: [], replaced: false };
  socket.on("duel:state", (view: DuelView) => { player.states.push(view); player.raw.push(JSON.stringify(view)); });
  socket.on("duel:replaced", () => { player.replaced = true; });
  await until(() => player.states.length > 0);
  return player;
};

export const refused = (socket: Socket): Promise<string> => new Promise((resolve) => socket.on("connect_error", (error) => resolve(error.message)));
export const last = (p: Player): DuelView => p.states[p.states.length - 1]!;
export const see = (p: Player, test: (view: DuelView) => unknown) => until(() => (test(last(p)) ? last(p) : undefined));
export const send = (p: Player, event: string, body: object = {}): Promise<DuelReply> => p.socket.timeout(2000).emitWithAck(event, body) as Promise<DuelReply>;

export const lobby = async (): Promise<{ a: Player; b: Player; roomId: string }> => {
  const [authA, authB] = [await login("a"), await login("b")];
  const ref = (await http().post("/games/duel/rooms").set(authA).send({ size: 10 })).body as DuelRoomRef;
  await http().post("/games/duel/rooms/join").set(authB).send({ code: ref.code });
  const a = await connect(authA, ref.roomId);
  const b = await connect(authB, ref.roomId);
  return { a, b, roomId: ref.roomId };
};

export const started = async () => {
  const room = await lobby();
  expect(await send(room.b, "duel:ready", { ready: true })).toEqual({ ok: true });
  expect(await send(room.a, "duel:start")).toEqual({ ok: true });
  await see(room.a, (v) => v.match?.status === "countdown");
  await clock.advance(3_000);
  await see(room.a, (v) => v.match?.phase === "open" && v.match.puzzle);
  await see(room.b, (v) => v.match?.phase === "open" && v.match.puzzle);
  return room;
};

export const wordOf = (view: DuelView): string => WORDS[Number(view.match!.puzzle!.meaningVi.replace("nghĩa ", ""))]!;
export const submission = (view: DuelView, correct = true, id = actionId()) => {
  const word = wordOf(view);
  const letters = [...word].filter((_, i) => view.match!.puzzle!.slots[i] === null).map((c) => (correct ? c : "z"));
  return { actionId: id, matchId: view.match!.matchId, roundIndex: view.match!.roundIndex, letters };
};

/** One word, A right and B as told; leaves both on the next one (or on the result). */
export const playWord = async (a: Player, b: Player, bRight = false) => {
  const index = last(a).match!.roundIndex;
  await send(a, "duel:submit", submission(last(a)));
  await send(b, "duel:submit", submission(last(b), bRight));
  await see(a, (v) => v.match?.reveal);
  await clock.advance(3_000);
  for (const p of [a, b]) await see(p, (v) => v.match?.status === "completed" || (v.match?.roundIndex === index + 1 && v.match.phase === "open"));
};

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

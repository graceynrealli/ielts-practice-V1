import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { DuelRoomRef, GameWord } from "@ielts/shared";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AppModule } from "../../app.module";
import { GOOGLE_VERIFIER } from "../../auth/google-verifier";
import { CMS_STORE } from "../../cms/cms-store";
import { MemoryCmsStore } from "../../cms/memory-cms-store";
import { MemoryStore } from "../../store/memory-store";
import { STORE } from "../../store/store";
import { GAMES_STORE } from "../games-store";
import { MemoryGamesStore } from "../memory-games-store";
import { DUEL_STORE } from "./duel-store";
import { MemoryDuelStore } from "./memory-duel-store";
import { TicketService } from "./ticket.service";

const FOOD = ["bread", "apple", "lemon", "grape", "pizza", "candy"];
const pool: GameWord[] = FOOD.map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${word}`, level: "A1", topic: "food", pos: "n" }));

beforeAll(() => {
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
});

type Auth = { Authorization: string };

let app: INestApplication;
let store: MemoryDuelStore;

const boot = async (enabled = true): Promise<void> => {
  process.env["DUEL_ENABLED"] = String(enabled);
  const users = new MemoryStore();
  store = new MemoryDuelStore();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(STORE).useValue(users)
    .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(users))
    .overrideProvider(GAMES_STORE).useValue(new MemoryGamesStore(pool))
    .overrideProvider(DUEL_STORE).useValue(store)
    .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async (token: string) => ({ sub: token, email: `${token}@example.com`, name: `Real ${token}` }) })
    .compile();
  app = moduleRef.createNestApplication();
  await app.init();
};

const http = () => request(app.getHttpServer());
const login = async (who: string): Promise<Auth> => {
  const res = await http().post("/auth/google").send({ idToken: who });
  return { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
};
const create = (auth: Auth, body: object = { size: 10 }) => http().post("/games/duel/rooms").set(auth).send(body);
const join = (auth: Auth, code: string) => http().post("/games/duel/rooms/join").set(auth).send({ code });

afterEach(async () => { await app.close(); });

describe("duel rooms", () => {
  it("creates a room with a code, seats a friend who types it in lower case, refuses a third", async () => {
    await boot();
    const [a, b, c] = [await login("a"), await login("b"), await login("c")];
    const created = await create(a, { size: 15, topic: "food" });
    expect(created.status).toBe(201);
    const { code, roomId } = created.body as DuelRoomRef;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect((await join(b, code.toLowerCase())).body).toEqual({ roomId, code, game: "ghepchu" });
    const third = await join(c, code);
    expect(third.status).toBe(409);
    expect(third.body).toMatchObject({ code: "ROOM_FULL" });
    expect((await store.getRoom(roomId))?.settings).toEqual({ topic: "food", size: 15 });
  });

  it("gives the same room back to a seated player who joins again", async () => {
    await boot();
    const a = await login("a");
    const ref = (await create(a)).body as DuelRoomRef;
    expect((await join(a, ref.code)).body).toEqual(ref);
  });

  it("names players with a nickname, never their Google name, and keeps it", async () => {
    await boot();
    const [a, b] = [await login("a"), await login("b")];
    const first = (await create(a)).body as DuelRoomRef;
    await join(b, first.code);
    const names = (await store.getRoom(first.roomId))!.players.map((p) => p!.nickname);
    for (const name of names) expect(name).toMatch(/^Mầm \d{4}$/);
    const second = (await create(a)).body as DuelRoomRef;
    expect((await store.getRoom(second.roomId))!.players[0]!.nickname).toBe(names[0]);
  });

  it("moves a player who opens a new room out of the one still waiting", async () => {
    await boot();
    const a = await login("a");
    const first = (await create(a)).body as DuelRoomRef;
    await create(a);
    expect((await store.getRoom(first.roomId))?.status).toBe("closed");
  });

  it("needs a signed-in player, a real size and a topic with words", async () => {
    await boot();
    const a = await login("a");
    expect((await http().post("/games/duel/rooms").send({ size: 10 })).status).toBe(401);
    expect((await create(a, { size: 11 })).status).toBe(400);
    expect((await create(a, { size: 10, topic: "space" })).body).toMatchObject({ code: "NOT_ENOUGH_WORDS" });
  });

  it("blocks an account after ten wrong codes in a minute", async () => {
    await boot();
    const [a, b] = [await login("a"), await login("b")];
    const { code } = (await create(a)).body as DuelRoomRef;
    for (let i = 0; i < 10; i += 1) expect((await join(b, "ZZZZZZ")).status).toBe(404);
    expect((await join(b, code)).status).toBe(429);
  });
});

describe("duel ticket", () => {
  it("works once and only for who asked", async () => {
    await boot();
    const a = await login("a");
    const res = await http().post("/games/duel/ticket").set(a);
    expect(res.status).toBe(201);
    const { ticket } = res.body as { ticket: string };
    const tickets = app.get(TicketService);
    expect(tickets.redeem(ticket)).toEqual(expect.any(String));
    expect(tickets.redeem(ticket)).toBeNull();
  });

  it("dies after a minute", async () => {
    await boot();
    const tickets = app.get(TicketService);
    const { ticket } = tickets.issue("u1", 0);
    expect(tickets.redeem(ticket, 60_001)).toBeNull();
  });
});

describe("duel reports", () => {
  const played = async (): Promise<{ a: Auth; b: Auth; matchId: string }> => {
    await boot();
    const [a, b] = [await login("a"), await login("b")];
    const ref = (await create(a)).body as DuelRoomRef;
    await join(b, ref.code);
    const players = (await store.getRoom(ref.roomId))!.players.map((p) => p!.userId) as [string, string];
    const matchId = randomUUID();
    await store.saveMatch({ matchId, game: "ghepchu", roomId: ref.roomId, players, winnerSeat: 0, endReason: "finished", words: [], startedAt: new Date(), endedAt: new Date() });
    return { a, b, matchId };
  };

  it("records the opponent, and a block keeps the two out of each other's rooms", async () => {
    const { a, b, matchId } = await played();
    expect((await http().post("/games/duel/reports").set(a).send({ matchId, block: true, reason: "nickname" })).status).toBe(204);
    expect(store.reports).toHaveLength(1);
    const ref = (await create(b)).body as DuelRoomRef;
    expect((await join(a, ref.code)).status).toBe(404);
  });

  it("is only open to the players of that match", async () => {
    const { matchId } = await played();
    const c = await login("c");
    expect((await http().post("/games/duel/reports").set(c).send({ matchId, block: false })).status).toBe(404);
  });
});

describe("duel switched off", () => {
  it("says so and hides every other endpoint", async () => {
    await boot(false);
    const a = await login("a");
    expect((await http().get("/games/duel/config").set(a)).body).toEqual({ enabled: false, games: { ghepchu: false, memory: false, wordsearch: false } });
    expect((await create(a)).status).toBe(404);
    expect((await http().post("/games/duel/ticket").set(a)).status).toBe(404);
  });
});

/** Makes a store call take as long as a real database, so that requests overlap. */
const slow = (method: "findRoomByCode" | "roomOf"): void => {
  const real = store[method].bind(store);
  vi.spyOn(store, method).mockImplementation(async (value: string) => {
    const read = await real(value);
    await new Promise((resolve) => setTimeout(resolve, 100));
    return read;
  });
};

describe("requests sent at the same time", () => {
  it("counts every wrong code", async () => {
    await boot();
    const a = await login("a");
    slow("findRoomByCode");
    const answers = await Promise.all(Array.from({ length: 30 }, () => join(a, "ZZZZZZ")));
    expect(answers.filter((res) => res.status === 404)).toHaveLength(10);
  });

  it("leaves one player in one room", async () => {
    await boot();
    const a = await login("a");
    slow("roomOf");
    const answers = await Promise.all([create(a), create(a)]);
    expect(answers.map((res) => res.status)).toEqual([201, 201]);
    expect(await store.openRoomIds()).toHaveLength(1);
  });

  it("keeps your waiting room when the code you type is for a full one", async () => {
    await boot();
    const [a, b, c] = [await login("a"), await login("b"), await login("c")];
    const full = (await create(a)).body as DuelRoomRef;
    await join(b, full.code);
    const own = (await create(c)).body as DuelRoomRef;
    expect((await join(c, full.code)).status).toBe(409);
    expect((await store.getRoom(own.roomId))!.status).toBe("waiting");
  });
});

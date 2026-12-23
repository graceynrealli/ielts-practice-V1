import "reflect-metadata";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { GameWord, RoundCreated } from "@ielts/shared";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { fixtureLesson, FIXTURE_ID } from "../test-support/lesson-fixture";
import { GAMES_STORE } from "./games-store";
import { MemoryGamesStore } from "./memory-games-store";

const demo = fixtureLesson();
const WORDS = ["house", "water", "money", "apple", "bread", "chair", "mouse", "horse", "tiger", "snake", "sheep", "zebra", "lemon", "grape", "pizza", "candy"];
const pool: GameWord[] = WORDS.map((word, i) => ({ id: `v${i}`, word, meaningVi: `nghĩa ${word}`, level: "A1" }));

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "games-lessons-"));
  writeFileSync(join(dir, `${FIXTURE_ID}.json`), JSON.stringify(demo));
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["LESSONS_DIR"] = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("games API", () => {
  let app: INestApplication;
  let auth: { Authorization: string };
  let store: MemoryGamesStore;
  const build = async (words: GameWord[]): Promise<void> => {
    store = new MemoryGamesStore(words);
    const users = new MemoryStore();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(users)
      .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(users))
      .overrideProvider(GAMES_STORE).useValue(store)
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async () => ({ sub: `g-${Math.random()}`, email: "g@example.com", name: "Hoa" }) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const res = await request(app.getHttpServer()).post("/auth/google").send({ idToken: "x" });
    auth = { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
  };
  beforeEach(() => build(pool));
  afterEach(async () => { await app.close(); });

  const http = () => request(app.getHttpServer());
  const start = (game: string) => http().post("/games/rounds").set(auth).send({ game });
  const complete = (id: string, body: Record<string, unknown>) => http().post(`/games/rounds/${id}/complete`).set(auth).send({ durationMs: 60_000, ...body });

  it("needs a login", async () => {
    expect((await http().post("/games/rounds").send({ game: "memory" })).status).toBe(401);
  });
  it("rejects an unknown game", async () => {
    expect((await start("poker")).status).toBe(400);
  });
  const manyWords: GameWord[] = Array.from({ length: 150 }, (_, i) => ({ id: `m${i}`, word: `w${"abcdefghij"[Math.floor(i / 100)]}${"abcdefghij"[Math.floor(i / 10) % 10]}${"abcdefghij"[i % 10]}`, meaningVi: `nghĩa ${i}`, level: "A1" }));
  type Memory = Extract<RoundCreated, { game: "memory" }>;
  const rebuild = async (words: GameWord[]): Promise<void> => { await app.close(); await build(words); };
  const startMemory = async (): Promise<Memory> => (await start("memory")).body as Memory;

  it("deals memory boards of 4, 6 and 8 pairs and pays 1 XP per 3 pairs", async () => {
    await rebuild(manyWords);
    const round = await startMemory();
    expect(round.boards.map((b) => b.length / 2)).toEqual([4, 6, 8, 8, 8]);
    const done = await complete(round.roundId, { pairs: 12, moves: 20 });
    expect(done.body).toMatchObject({ completed: true, wordsDone: 12, wordsTotal: 34, xpEarned: 4, xpAwarded: 4 });
  });
  it("memory: fewer than one board earns nothing", async () => {
    const done = await complete((await startMemory()).roundId, { pairs: 3, moves: 9 });
    expect(done.body).toMatchObject({ completed: false, xpAwarded: 0, reason: "incomplete" });
  });
  it("memory: never counts more pairs than were dealt, nor more than the moves", async () => {
    const short = await startMemory();
    expect(short.boards.map((b) => b.length / 2)).toEqual([4, 6]);
    expect((await complete(short.roundId, { pairs: 40, moves: 40 })).body).toMatchObject({ wordsDone: 10, wordsTotal: 10 });
    expect((await complete((await startMemory()).roundId, { pairs: 8, moves: 2 })).body).toMatchObject({ wordsDone: 0, xpAwarded: 0 });
  });
  it("memory: a time too short for the pairs gives no XP", async () => {
    const done = await complete((await startMemory()).roundId, { pairs: 8, moves: 8, durationMs: 3000 });
    expect(done.body).toMatchObject({ xpAwarded: 0, reason: "too_fast" });
  });
  it("memory: uses the board style the admin saved, and only with the permission", async () => {
    await rebuild(manyWords);
    expect((await startMemory()).style).toBe("cards");
    const put = (body: unknown, headers: { Authorization: string }) => http().put("/admin/game-config/memory").set(headers).send(body as object);
    expect((await put({ style: "hive" }, auth)).status).toBe(403);
    const users = app.get<MemoryCmsStore>(CMS_STORE);
    const me = JSON.parse(Buffer.from(auth.Authorization.split(".")[1]!, "base64url").toString()) as { sub: string };
    const role = await users.findRoleByKey("admin");
    await users.setUserRoles(me.sub, [role!.id]);
    expect((await put({ style: "cube" }, auth)).status).toBe(400);
    expect((await put({ style: "hive" }, auth)).body).toMatchObject({ style: "hive", updatedBy: me.sub });
    expect((await http().get("/admin/game-config/memory").set(auth)).body).toMatchObject({ style: "hive" });
    expect((await startMemory()).style).toBe("hive");
    expect((await users.listAudit(5))[0]).toMatchObject({ action: "game.config.update", detail: { old: { style: "cards" }, new: { style: "hive" } } });
  });
  it("a new ván deals different words while fresh words exist", async () => {
    await rebuild(manyWords);
    const ids = (r: Memory) => r.boards.flat().map((c) => c.wordId);
    const first = await startMemory();
    await complete(first.roundId, { pairs: 34, moves: 34 });
    const b = new Set(ids(await startMemory()));
    expect(ids(first).some((id) => b.has(id))).toBe(false);
  });
  it("memory: a web build from before boards can still play and earn XP", async () => {
    await rebuild(manyWords);
    const round = (await start("memory")).body as Memory & { cards: Memory["boards"][number] };
    expect(round.cards).toEqual(round.boards[0]);
    // That build reports only its moves, and only once every card is matched.
    const done = await complete(round.roundId, { moves: 9 });
    expect(done.body).toMatchObject({ completed: true, wordsDone: 4, xpAwarded: 1 });
  });
  it("memory: only words on boards the learner reached count as seen", async () => {
    await rebuild(manyWords);
    const markSeen = vi.spyOn(store, "markSeen");
    const round = await startMemory();
    expect(markSeen).not.toHaveBeenCalled();
    // 5 pairs: board 1 cleared, board 2 reached.
    await complete(round.roundId, { pairs: 5, moves: 7 });
    const reached = new Set(round.boards.slice(0, 2).flat().map((c) => c.wordId));
    expect(new Set(markSeen.mock.calls[0]![1])).toEqual(reached);
    expect(reached.size).toBe(10);
  });
  it("ghép chữ: right letters pay 1 XP per word, wrong letters pay nothing", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    expect(round.puzzles).toHaveLength(3);
    const wrong = await complete(round.roundId, { answers: round.puzzles.map((p) => p.slots.filter((s) => s === null).map(() => "z")) });
    expect(wrong.body).toMatchObject({ completed: false, xpAwarded: 0 });
  });
  it("ghép chữ: the right letters in the empty slots complete the ván and pay 1 XP per word", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    const answers = round.puzzles.map((p) => {
      const word = p.meaningVi.replace("nghĩa ", "");
      return [...word].filter((_, i) => p.slots[i] === null);
    });
    const done = await complete(round.roundId, { answers });
    expect(done.body).toMatchObject({ completed: true, wordsDone: 3, xpEarned: 3, xpAwarded: 3 });
  });
  it("ghép chữ check: tells right from wrong letters and is limited to the owner and the game", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    const p = round.puzzles[0]!;
    const word = p.meaningVi.replace("nghĩa ", "");
    const right = [...word].filter((_, i) => p.slots[i] === null);
    const check = (letters: string[]) => http().post(`/games/rounds/${round.roundId}/check`).set(auth).send({ index: 0, letters });
    expect((await check(right)).body).toEqual({ correct: true });
    expect((await check(right.map(() => "z"))).body).toEqual({ correct: false });
    const memory = (await start("memory")).body as { roundId: string };
    expect((await http().post(`/games/rounds/${memory.roundId}/check`).set(auth).send({ index: 0, letters: [] })).status).toBe(404);
  });
  it("tìm từ: counts only words that are in the round", async () => {
    const round = (await start("wordsearch")).body as Extract<RoundCreated, { game: "wordsearch" }>;
    expect(round.grid.cells).toHaveLength(8);
    const done = await complete(round.roundId, { foundWords: [...round.grid.words, "fake"] });
    expect(done.body).toMatchObject({ completed: true, wordsDone: 5, xpEarned: 5, xpAwarded: 5 });
  });
  type Search = Extract<RoundCreated, { game: "wordsearch" }>;
  /** 40 words, none inside another, 3 to 7 letters. */
  const SEARCH_WORDS = [
    "cat", "dog", "sun", "pig", "bus", "map", "egg", "hat", "cup", "bed",
    "fish", "milk", "frog", "lamp", "desk", "king", "bird", "duck", "leaf", "wolf",
    "house", "water", "money", "apple", "bread", "chair", "tiger", "snake", "sheep", "zebra",
    "banana", "orange", "window", "garden", "pencil", "rabbit", "monkey", "school", "flower", "doctor",
  ];
  const searchPool: GameWord[] = SEARCH_WORDS.map((word, i) => ({ id: `s${i}`, word, meaningVi: `nghĩa ${word}`, level: "A1", topic: "daily", exampleEn: `The ${word}.` }));
  const travel: GameWord[] = ["hotel", "ticket", "airport", "luggage"].map((word, i) => ({ id: `t${i}`, word, meaningVi: `nghĩa ${word}`, level: "A2", topic: "travel", exampleEn: `The ${word}.` }));
  const search = (body: Record<string, unknown>) => http().post("/games/rounds").set(auth).send({ game: "wordsearch", ...body });

  it.each([
    ["easy", 8, 5],
    ["mid", 9, 6],
    ["hard", 10, 8],
  ])("tìm từ %s: a %i board with %i words, each with its meaning and first cell", async (level, size, count) => {
    await rebuild(searchPool);
    const res = await search({ level });
    expect(res.status).toBe(201);
    const { grid, roundId } = res.body as Search;
    expect(grid).toMatchObject({ level, size });
    expect(grid.cells).toHaveLength(size);
    expect(grid.cells.every((line) => line.length === size)).toBe(true);
    expect(grid.words).toHaveLength(count);
    expect(grid.entries.map((e) => e.word)).toEqual(grid.words);
    for (const entry of grid.entries) {
      expect(entry).toMatchObject({ meaningVi: `nghĩa ${entry.word}`, exampleEn: `The ${entry.word}.` });
      expect(grid.cells[entry.row]?.[entry.col]).toBe(entry.word[0]);
    }
    const done = await complete(roundId, { foundWords: grid.words });
    expect(done.body).toMatchObject({ completed: true, wordsDone: count, xpAwarded: count });
  });
  it("tìm từ: a body from an old client plays the easy level with plain string words", async () => {
    await rebuild(searchPool);
    const { grid } = (await search({})).body as Search;
    expect(grid).toMatchObject({ level: "easy", size: 8 });
    expect(grid.words).toHaveLength(5);
    expect(grid.words.every((w) => typeof w === "string")).toBe(true);
  });
  it("tìm từ: a topic with only A2 words still deals to an A1 learner, with fewer words", async () => {
    await rebuild([...searchPool, ...travel]);
    const res = await search({ level: "mid", topic: "travel" });
    expect(res.status).toBe(201);
    const { grid, roundId } = res.body as Search;
    expect([...grid.words].sort()).toEqual(["airport", "hotel", "luggage", "ticket"]);
    expect((await complete(roundId, { foundWords: grid.words })).body).toMatchObject({ completed: true, wordsTotal: 4, xpAwarded: 4 });
  });
  it("tìm từ: an unknown topic, or one with under 3 usable words, is a 409", async () => {
    await rebuild([...searchPool, ...travel.slice(0, 2)]);
    expect((await search({ topic: "space" })).status).toBe(409);
    expect((await search({ topic: "travel" })).status).toBe(409);
  });
  it("tìm từ: rejects an unknown level or a malformed topic", async () => {
    expect((await search({ level: "expert" })).status).toBe(400);
    expect((await search({ topic: "a b" })).status).toBe(400);
  });
  it("tìm từ: a repeated found word counts once", async () => {
    await rebuild(searchPool);
    const { grid, roundId } = (await search({})).body as Search;
    const done = await complete(roundId, { foundWords: Array.from({ length: 5 }, () => grid.words[0]!) });
    expect(done.body).toMatchObject({ completed: false, wordsDone: 1, xpAwarded: 0 });
  });
  it("topics: counts the published words of each topic, and needs a login", async () => {
    await rebuild([...travel, ...searchPool]);
    expect((await http().get("/games/topics")).status).toBe(401);
    const res = await http().get("/games/topics").set(auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ topics: [{ key: "daily", count: 40 }, { key: "travel", count: 4 }] });
  });
  it("is idempotent: completing twice does not pay twice", async () => {
    const round = (await start("wordsearch")).body as Extract<RoundCreated, { game: "wordsearch" }>;
    const first = await complete(round.roundId, { foundWords: round.grid.words });
    const again = await complete(round.roundId, { foundWords: round.grid.words });
    expect((first.body as { xpAwarded: number }).xpAwarded).toBe(5);
    expect(again.body).toMatchObject({ xpAwarded: 5, dailyXpToday: 5 });
  });
  it("an impossible time gives no XP", async () => {
    const round = (await start("wordsearch")).body as Extract<RoundCreated, { game: "wordsearch" }>;
    const res = await complete(round.roundId, { foundWords: round.grid.words, durationMs: 200 });
    expect(res.body).toMatchObject({ xpAwarded: 0, reason: "too_fast" });
  });
  it("stops paying at the daily cap of 20 XP but keeps working", async () => {
    let total = 0;
    for (let i = 0; i < 6; i += 1) {
      const round = (await start("wordsearch")).body as Extract<RoundCreated, { game: "wordsearch" }>;
      const res = await complete(round.roundId, { foundWords: round.grid.words });
      total += (res.body as { xpAwarded: number }).xpAwarded;
    }
    expect(total).toBe(20);
  });
  it("another user's round is a 404", async () => {
    const round = (await start("memory")).body as { roundId: string };
    const other = await http().post("/auth/google").send({ idToken: "y" });
    const token = (other.body as { accessToken: string }).accessToken;
    const res = await http().post(`/games/rounds/${round.roundId}/complete`).set({ Authorization: `Bearer ${token}` }).send({ durationMs: 60000, pairs: 4, moves: 8 });
    expect(res.status).toBe(404);
  });
  it("409 when there are not enough published words", async () => {
    await app.close();
    await build(pool.slice(0, 3));
    expect((await start("memory")).status).toBe(409);
  });
});

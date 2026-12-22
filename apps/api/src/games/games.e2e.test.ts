import "reflect-metadata";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { GameWord, RoundCreated } from "@ielts/shared";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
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
  it("deals a memory deck with 6 pairs and pays by moves", async () => {
    const res = await start("memory");
    expect(res.status).toBe(201);
    const round = res.body as Extract<RoundCreated, { game: "memory" }>;
    expect(round.cards).toHaveLength(12);
    const done = await complete(round.roundId, { moves: 10 });
    expect(done.body).toMatchObject({ completed: true, wordsDone: 6, wordsTotal: 6 });
    expect((done.body as { xpAwarded: number }).xpAwarded).toBeGreaterThan(0);
  });
  it("a new ván deals different words while fresh words exist", async () => {
    const a = (await start("memory")).body as Extract<RoundCreated, { game: "memory" }>;
    const b = (await start("memory")).body as Extract<RoundCreated, { game: "memory" }>;
    const ids = (r: typeof a) => new Set(r.cards.map((c) => c.wordId));
    expect([...ids(a)].some((id) => ids(b).has(id))).toBe(false);
  });
  it("ghép chữ: right letters pay 1 XP per word, wrong letters pay nothing", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    expect(round.puzzles).toHaveLength(10);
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
    expect(done.body).toMatchObject({ completed: true, wordsDone: 10, xpEarned: 10, xpAwarded: 10 });
    expect((done.body as { missed?: unknown }).missed).toEqual([]);
  });
  const solve = (round: Extract<RoundCreated, { game: "ghepchu" }>, solved: number) =>
    round.puzzles.map((p, i) => (i < solved ? [...p.meaningVi.replace("nghĩa ", "")].filter((_, j) => p.slots[j] === null) : []));

  it("ghép chữ: skipped words still pay for the solved ones and are revealed after the ván ends", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    const done = await complete(round.roundId, { answers: solve(round, 7) });
    expect(done.body).toMatchObject({ completed: false, wordsDone: 7, wordsTotal: 10, xpAwarded: 7 });
    expect(done.body).not.toHaveProperty("reason");
    const missed = (done.body as { missed: { word: string; meaningVi: string }[] }).missed;
    expect(missed.map((m) => m.meaningVi)).toEqual(round.puzzles.slice(7).map((p) => p.meaningVi));
    expect(missed.every((m) => m.meaningVi === `nghĩa ${m.word}`)).toBe(true);
  });
  it("ghép chữ: revealed words cannot be sent back for more XP", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    await complete(round.roundId, { answers: solve(round, 0) });
    const again = await complete(round.roundId, { answers: solve(round, 10) });
    expect(again.body).toMatchObject({ wordsDone: 0, xpAwarded: 0, reason: "incomplete" });
  });
  it("ghép chữ: the minimum time counts solved words, not skipped ones", async () => {
    const round = (await start("ghepchu")).body as Extract<RoundCreated, { game: "ghepchu" }>;
    const done = await complete(round.roundId, { answers: solve(round, 2), durationMs: 5000 });
    expect(done.body).toMatchObject({ wordsDone: 2, xpAwarded: 2 });
  });
  it("other games reveal nothing", async () => {
    const round = (await start("wordsearch")).body as Extract<RoundCreated, { game: "wordsearch" }>;
    expect((await complete(round.roundId, { foundWords: [] })).body).not.toHaveProperty("missed");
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
    const res = await http().post(`/games/rounds/${round.roundId}/complete`).set({ Authorization: `Bearer ${token}` }).send({ durationMs: 60000, moves: 8 });
    expect(res.status).toBe(404);
  });
  it("409 when there are not enough published words", async () => {
    await app.close();
    await build(pool.slice(0, 3));
    expect((await start("memory")).status).toBe(409);
  });
});

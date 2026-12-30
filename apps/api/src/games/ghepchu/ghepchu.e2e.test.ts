import "reflect-metadata";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DEFAULT_GAME_XP_CONFIG, type GameWord, type GhepChuPuzzle, type RoundCreated, type RoundResult } from "@ielts/shared";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../../app.module";
import { GOOGLE_VERIFIER } from "../../auth/google-verifier";
import { CMS_STORE, type CmsStore } from "../../cms/cms-store";
import { MemoryCmsStore } from "../../cms/memory-cms-store";
import { MemoryStore } from "../../store/memory-store";
import { STORE } from "../../store/store";
import { fixtureLesson, FIXTURE_ID } from "../../test-support/lesson-fixture";
import { GAMES_STORE } from "../games-store";
import { MemoryGamesStore } from "../memory-games-store";

const FOOD = ["bread", "apple", "lemon", "grape", "pizza", "candy", "water", "mango", "peach", "melon", "onion", "salad"];
const HOME = ["chair", "table", "house"];
const word = (text: string, i: number, topic: string): GameWord => ({ id: `${topic}${i}`, word: text, meaningVi: `nghĩa ${text}`, level: "A1", topic, pos: "n", exampleEn: `A ${text}.` });
const pool = [...FOOD.map((w, i) => word(w, i, "food")), ...HOME.map((w, i) => word(w, i, "home"))];

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "ghepchu-lessons-"));
  writeFileSync(join(dir, `${FIXTURE_ID}.json`), JSON.stringify(fixtureLesson()));
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["LESSONS_DIR"] = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

type Round = Extract<RoundCreated, { game: "ghepchu" }>;
const missing = (p: GhepChuPuzzle): string[] => [...p.word].filter((_, i) => p.slots[i] === null);
const wrongLetters = (p: GhepChuPuzzle): string[] => missing(p).map(() => "q");

describe("ghép chữ API", () => {
  let app: INestApplication;
  let auth: { Authorization: string };
  let games: MemoryGamesStore;

  beforeEach(async () => {
    const users = new MemoryStore();
    games = new MemoryGamesStore(pool);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(users)
      .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(users))
      .overrideProvider(GAMES_STORE).useValue(games)
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async () => ({ sub: `g-${Math.random()}`, email: "g@example.com", name: "Hoa" }) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    auth = await login();
  });
  afterEach(async () => { await app.close(); });

  const http = () => request(app.getHttpServer());
  const login = async () => {
    const res = await http().post("/auth/google").send({ idToken: "x" });
    return { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
  };
  const post = (path: string, body: object) => http().post(`/games${path}`).set(auth).send(body);
  const deal = async (body: object = { topic: "food" }): Promise<Round> => (await post("/rounds", { game: "ghepchu", ...body })).body as Round;
  const check = (r: Round, index: number, letters: string[], attempt = 1) => post(`/rounds/${r.roundId}/check`, { index, letters, attempt });
  const solve = async (r: Round, indexes = r.puzzles.map((_, i) => i)) => {
    const results = [];
    for (const i of indexes) results.push((await check(r, i, missing(r.puzzles[i]!), 9)).body as { added: number; streak: number; hints: number });
    return results;
  };
  const complete = async (r: Round, durationMs = 60_000) => (await post(`/rounds/${r.roundId}/complete`, { durationMs })).body as RoundResult;
  const hint = (r: Round, index: number, use: number) => post(`/rounds/${r.roundId}/hint`, { index, use, filled: missing(r.puzzles[index]!).map(() => null) });
  const progress = async () => (await http().get("/games/ghepchu/progress").set(auth)).body as { hints: number; giftAvailable: boolean; topics: { key: string; total: number; learned: number; stars: number }[] };
  const fail = async (r: Round, index: number, times: number) => { for (let a = 1; a <= times; a += 1) await check(r, index, wrongLetters(r.puzzles[index]!), a); };

  it("needs a login", async () => {
    expect((await http().get("/games/ghepchu/progress")).status).toBe(401);
    expect((await http().post("/games/ghepchu/gift").send({})).status).toBe(401);
  });
  it("deals 10 words of the chosen topic with what the screen needs", async () => {
    const r = await deal();
    expect(r.puzzles).toHaveLength(10);
    expect(r.puzzles.every((p) => p.topic === "food" && p.word.length > 0 && p.exampleEn.length > 0)).toBe(true);
    expect(r.hints).toBe(5);
  });
  it("shortens a ván on a thin topic and refuses one under 4 words", async () => {
    expect((await deal({ size: 15 })).puzzles).toHaveLength(15);
    expect((await post("/rounds", { game: "ghepchu", topic: "home" })).status).toBe(409);
    expect((await post("/rounds", { game: "ghepchu", size: 12 })).status).toBe(400);
  });
  it("counts wrong tries once per attempt and allows the answer after two", async () => {
    const r = await deal();
    const bad = wrongLetters(r.puzzles[0]!);
    expect((await check(r, 0, bad, 1)).body).toMatchObject({ correct: false, wrongCount: 1, canReveal: false });
    expect((await check(r, 0, bad, 1)).body).toMatchObject({ wrongCount: 1 });
    expect((await post(`/rounds/${r.roundId}/reveal`, { index: 0 })).status).toBe(409);
    expect((await check(r, 0, bad, 2)).body).toMatchObject({ wrongCount: 2, canReveal: true });
    expect((await post(`/rounds/${r.roundId}/reveal`, { index: 0 })).status).toBe(201);
    expect((await check(r, 0, missing(r.puzzles[0]!), 3)).status).toBe(409);
  });
  it("gives a hint for one point, only once per use, at most twice per word", async () => {
    const r = await deal();
    const index = r.puzzles.findIndex((p) => p.maxHints === 2);
    const first = (await hint(r, index, 1)).body as { position: number; letter: string };
    expect(r.puzzles[index]!.word[first.position]).toBe(first.letter);
    expect(first).toMatchObject({ hints: 4, used: 1, max: 2 });
    expect((await hint(r, index, 1)).body).toMatchObject({ position: first.position, hints: 4 });
    expect((await hint(r, index, 2)).body).toMatchObject({ hints: 3, used: 2 });
    expect((await hint(r, index, 3)).status).toBe(400);
  });
  it("does not open the last blank left for the learner", async () => {
    const r = await deal();
    const p = r.puzzles[0]!;
    const almost = missing(p).map((letter, i) => (i === 0 ? null : letter));
    const res = await post(`/rounds/${r.roundId}/hint`, { index: 0, use: 1, filled: almost });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: "WORD_LIMIT" });
  });
  it("refuses a hint when the bag is empty", async () => {
    const r = await deal();
    const opened: number[] = [];
    for (let i = 0; opened.length < 5; i += 1) {
      for (let use = 1; use <= r.puzzles[i]!.maxHints && opened.length < 5; use += 1) opened.push((await hint(r, i, use)).status);
    }
    const last = r.puzzles.length - 1;
    expect((await hint(r, last, 1)).body).toMatchObject({ code: "NO_HINTS" });
  });
  it("pays a hint for every third clean word, finishing and three stars", async () => {
    const r = await deal();
    const results = await solve(r);
    expect(results.map((x) => x.added)).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    const done = await complete(r);
    expect(done).toMatchObject({ completed: true, wordsDone: 10, xpAwarded: 10 });
    expect(done.ghepchu).toMatchObject({ stars: 3, added: 2, hints: 10 });
    expect(await complete(r)).toMatchObject({ xpAwarded: 10, ghepchu: { added: 2, hints: 10 } });
    const food = (await progress()).topics.find((t) => t.key === "food");
    expect(food).toEqual({ key: "food", total: 12, learned: 10, stars: 3 });
  });
  it("pays by the configured rule and cap", async () => {
    const config = { ...DEFAULT_GAME_XP_CONFIG, dailyCap: 7, games: { ...DEFAULT_GAME_XP_CONFIG.games, ghepchu: { ...DEFAULT_GAME_XP_CONFIG.games.ghepchu, solo: { mode: "per_word" as const, xp: 4, every: 5, max: null } } } };
    await app.get<CmsStore>(CMS_STORE).updateGameXpConfig(0, config, "admin", { actorId: "admin", action: "game_xp.config.update", entity: "game_xp_config", entityId: "1", detail: {} });
    const r = await deal();
    await solve(r);
    expect(await complete(r)).toMatchObject({ xpEarned: 8, xpAwarded: 7, dailyXpToday: 7, dailyCap: 7 });
  });
  it("gives the first-ván bonus only with a word the learner solved", async () => {
    const shown = await deal();
    for (const i of shown.puzzles.keys()) {
      await fail(shown, i, 2);
      await post(`/rounds/${shown.roundId}/reveal`, { index: i });
    }
    expect(await complete(shown)).toMatchObject({ completed: true, wordsDone: 0, xpBonus: 0 });
    const solved = await deal();
    await solve(solved);
    expect(await complete(solved)).toMatchObject({ xpAwarded: 10, xpBonus: 5 });
    expect(await complete(solved)).toMatchObject({ xpBonus: 5 });
  });
  it("gives no XP or bonus to a ván finished too fast", async () => {
    const r = await deal();
    await solve(r);
    expect(await complete(r, 500)).toMatchObject({ xpAwarded: 0, reason: "too_fast", ghepchu: { added: 0 } });
  });
  it("gives nothing for an unfinished ván but keeps the learned words", async () => {
    const r = await deal();
    await solve(r, [0]);
    expect(await complete(r)).toMatchObject({ completed: false, xpAwarded: 0, reason: "incomplete" });
    expect((await progress()).topics.find((t) => t.key === "food")).toMatchObject({ learned: 1, stars: 0 });
  });
  it("reviews the words that were not clean and pays that once per first ván", async () => {
    const r = await deal();
    for (const i of [0, 1, 2]) await fail(r, i, 1);
    await solve(r);
    await complete(r);
    const review = await deal({ reviewOf: r.roundId });
    expect(review.puzzles.map((p) => p.word).sort()).toEqual([0, 1, 2].map((i) => r.puzzles[i]!.word).sort());
    for (const i of [0, 1, 2]) await fail(review, i, 1);
    await solve(review);
    expect((await complete(review)).ghepchu).toMatchObject({ added: 2 });
    const again = await deal({ reviewOf: review.roundId });
    await solve(again);
    expect((await complete(again)).ghepchu).toMatchObject({ added: 0 });
  });
  it("finishes a running ván after a word is hidden, and never deals that word again", async () => {
    const r = await deal();
    const hidden = r.puzzles[0]!.word;
    for (const i of [0, 1]) await fail(r, i, 1);
    games.hide(pool.find((w) => w.word === hidden)!.id);
    await solve(r);
    expect(await complete(r)).toMatchObject({ completed: true, wordsTotal: 10 });
    const review = await deal({ reviewOf: r.roundId });
    expect(review.puzzles.map((p) => p.word)).toEqual([r.puzzles[1]!.word]);
  });
  it("has nothing to review after a clean ván, and rejects an unfinished or foreign one", async () => {
    const r = await deal();
    expect((await post("/rounds", { game: "ghepchu", reviewOf: r.roundId })).status).toBe(404);
    await solve(r);
    await complete(r);
    expect((await post("/rounds", { game: "ghepchu", reviewOf: r.roundId })).status).toBe(409);
    auth = await login();
    expect((await post("/rounds", { game: "ghepchu", reviewOf: r.roundId })).status).toBe(404);
    expect((await check(r, 0, [], 1)).status).toBe(404);
  });
  it("gives the daily gift once", async () => {
    expect((await progress()).giftAvailable).toBe(true);
    expect((await post("/ghepchu/gift", { tzOffsetMinutes: 420 })).body).toEqual({ hints: 8, added: 3 });
    expect((await post("/ghepchu/gift", { tzOffsetMinutes: 420 })).status).toBe(409);
    expect((await progress())).toMatchObject({ hints: 8, giftAvailable: false });
  });
  it("does not check a word of another game's ván", async () => {
    const memory = (await post("/rounds", { game: "memory" })).body as { roundId: string };
    expect((await post(`/rounds/${memory.roundId}/check`, { index: 0, letters: [] })).status).toBe(404);
  });
  it("leaves a ván the old API already finished untouched", async () => {
    const r = await deal();
    const userId = (JSON.parse(Buffer.from(auth.Authorization.split(".")[1]!, "base64url").toString()) as { sub: string }).sub;
    await games.completeRound(userId, r.roundId, { wordsDone: 3, moves: null, durationMs: 9000, xpEarned: 3, reason: null, completedAt: new Date() }, { since: new Date(0), bonusDay: "2000-01-01" }, () => ({ xpAwarded: 3, xpBonus: 0, bonusInCap: false, claimsBonus: false }));
    expect(await complete(r)).toMatchObject({ wordsDone: 3, xpAwarded: 3, dailyXpToday: 3 });
    expect(await complete(r)).not.toHaveProperty("reason");
  });
  it("answers a solved word again for a client that sends no attempt number", async () => {
    const r = await deal();
    const again = () => post(`/rounds/${r.roundId}/check`, { index: 0, letters: missing(r.puzzles[0]!) });
    await again();
    expect((await again()).body).toMatchObject({ correct: true, added: 0 });
    expect((await post(`/rounds/${r.roundId}/check`, { index: 0, letters: wrongLetters(r.puzzles[0]!) })).body).toMatchObject({ correct: false, wrongCount: 0 });
  });
  it("does not review a ván that was handed in unfinished", async () => {
    const r = await deal();
    await complete(r);
    expect((await post("/rounds", { game: "ghepchu", reviewOf: r.roundId })).status).toBe(404);
  });
  it("still serves a web build from before the new screen", async () => {
    const r = await deal({});
    const res = await post(`/rounds/${r.roundId}/check`, { index: 0, letters: missing(r.puzzles[0]!) });
    expect(res.body).toMatchObject({ correct: true });
  });
});

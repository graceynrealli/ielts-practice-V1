import "reflect-metadata";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { banChuResultSchema, banChuRoundSchema, type BanChuRound, type GameWord } from "@ielts/shared";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../../app.module";
import { GOOGLE_VERIFIER } from "../../auth/google-verifier";
import { CMS_STORE } from "../../cms/cms-store";
import { MemoryCmsStore } from "../../cms/memory-cms-store";
import { MemoryStore } from "../../store/memory-store";
import { STORE } from "../../store/store";
import { fixtureLesson, FIXTURE_ID } from "../../test-support/lesson-fixture";
import { GAMES_STORE } from "../games-store";
import { MemoryGamesStore } from "../memory-games-store";

const letter = (n: number): string => "abcdefghij"[n % 10]!;
const words = (count: number): GameWord[] =>
  Array.from({ length: count }, (_, i) => ({ id: `w${i}`, word: `w${letter(Math.floor(i / 100))}${letter(Math.floor(i / 10))}${letter(i)}`, meaningVi: `nghĩa ${i}`, level: "A1" }));

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "ban-chu-lessons-"));
  writeFileSync(join(dir, `${FIXTURE_ID}.json`), JSON.stringify(fixtureLesson()));
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["LESSONS_DIR"] = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("Bắn chữ API", () => {
  let app: INestApplication;
  let auth: { Authorization: string };
  let store: MemoryGamesStore;

  const http = () => request(app.getHttpServer());
  const login = async (): Promise<{ Authorization: string }> => {
    const res = await http().post("/auth/google").send({ idToken: "x" });
    return { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
  };
  const build = async (pool: GameWord[]): Promise<void> => {
    store = new MemoryGamesStore(pool);
    const users = new MemoryStore();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(users)
      .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(users))
      .overrideProvider(GAMES_STORE).useValue(store)
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async () => ({ sub: `g-${Math.random()}`, email: "g@example.com", name: "Hoa" }) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    auth = await login();
  };
  const rebuild = async (pool: GameWord[]): Promise<void> => { await app.close(); await build(pool); };

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-24T03:00:00Z"));
    vi.stubEnv("BAN_CHU_ENABLED", "true");
    await build(words(200));
  });
  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  const start = (headers = auth) => http().post("/games/ban-chu/rounds").set(headers);
  const deal = async (): Promise<BanChuRound> => banChuRoundSchema.parse((await start()).body);
  const complete = (id: string, body: object, headers = auth) => http().post(`/games/ban-chu/rounds/${id}/complete`).set(headers).send(body);
  const play = (seconds: number): void => { vi.setSystemTime(Date.now() + seconds * 1000); };
  const ids = (round: BanChuRound, count = round.words.length): string[] => round.words.slice(0, count).map((w) => w.id);
  const answer = (round: BanChuRound, count: number) => ({ correctWordIds: ids(round, count), seenWordIds: ids(round, count) });

  it("tells anyone whether the game is on", async () => {
    expect((await http().get("/games/ban-chu/config")).body).toEqual({ enabled: true });
    vi.stubEnv("BAN_CHU_ENABLED", "1");
    expect((await http().get("/games/ban-chu/config")).body).toEqual({ enabled: false });
  });
  it("needs a login to play", async () => {
    expect((await http().post("/games/ban-chu/rounds")).status).toBe(401);
    expect((await http().post("/games/ban-chu/rounds/x/complete").send({})).status).toBe(401);
  });
  it("deals no ván while the game is off", async () => {
    vi.stubEnv("BAN_CHU_ENABLED", "false");
    expect((await start()).status).toBe(404);
  });
  it("deals 80 different words and records none as seen yet", async () => {
    const markSeen = vi.spyOn(store, "markSeen");
    const res = await start();
    expect(res.status).toBe(201);
    const round = banChuRoundSchema.parse(res.body);
    expect(new Set(ids(round)).size).toBe(80);
    expect(markSeen).not.toHaveBeenCalled();
    const second = await deal();
    expect(second.roundId).not.toBe(round.roundId);
  });
  it("needs at least 50 eligible words", async () => {
    await rebuild(words(49));
    expect((await start()).status).toBe(409);
  });
  it("pays 1 XP per word, at most 8 a ván and 20 a day", async () => {
    const results = [];
    for (let i = 0; i < 3; i += 1) {
      const round = await deal();
      play(120);
      results.push(banChuResultSchema.parse((await complete(round.roundId, answer(round, 12))).body));
    }
    expect(results[0]).toMatchObject({ wordsCounted: 12, xpEarned: 8, xpAwarded: 8, xpMaxPerRound: 8, dailyXpToday: 8, dailyCap: 20 });
    expect(results.map((r) => r.xpAwarded)).toEqual([8, 8, 4]);
    expect(results[0]).not.toHaveProperty("reason");
  });
  it("shares the 20 XP a day with the other games", async () => {
    // 12 memory pairs pay 4 XP each ván, so five ván use up the whole day.
    for (let i = 0; i < 5; i += 1) {
      const memory = (await http().post("/games/rounds").set(auth).send({ game: "memory" })).body as { roundId: string };
      await http().post(`/games/rounds/${memory.roundId}/complete`).set(auth).send({ durationMs: 60_000, pairs: 12, moves: 20 });
    }
    const round = await deal();
    play(120);
    expect((await complete(round.roundId, answer(round, 8))).body).toMatchObject({ xpEarned: 8, xpAwarded: 0, dailyXpToday: 20 });
  });
  it("deals only a-z words", async () => {
    await rebuild([...words(50), { id: "odd", word: "o'clock", meaningVi: "giờ đúng", level: "A1" }]);
    expect(ids(await deal())).not.toContain("odd");
  });
  it("counts no more than one word per second played", async () => {
    const round = await deal();
    play(3);
    expect((await complete(round.roundId, answer(round, 6))).body).toMatchObject({ wordsCounted: 3, xpAwarded: 3, reason: "too_fast" });
  });
  it("ignores ids outside the batch and repeats", async () => {
    const round = await deal();
    play(60);
    const [a] = ids(round, 1);
    const res = await complete(round.roundId, { correctWordIds: [a, a, "nope"], seenWordIds: ["nope"] });
    expect(res.body).toMatchObject({ wordsCounted: 1, xpAwarded: 1 });
  });
  it("a second submission returns the stored result and adds nothing", async () => {
    const round = await deal();
    play(60);
    await complete(round.roundId, answer(round, 2));
    const again = await complete(round.roundId, answer(round, 8));
    expect(again.body).toMatchObject({ wordsCounted: 2, xpAwarded: 2, dailyXpToday: 2 });
  });
  it("avoids the words the learner saw, once the ván is handed in", async () => {
    const round = await deal();
    play(120);
    await complete(round.roundId, { correctWordIds: [], seenWordIds: ids(round, 30) });
    const next = new Set(ids(await deal()));
    expect(ids(round, 30).filter((id) => next.has(id))).toEqual([]);
  });
  it("still takes the result after the game is switched off", async () => {
    const round = await deal();
    play(60);
    vi.stubEnv("BAN_CHU_ENABLED", "false");
    expect((await complete(round.roundId, answer(round, 1))).status).toBe(201);
  });
  it("rejects a malformed result", async () => {
    const round = await deal();
    expect((await complete(round.roundId, { correctWordIds: "x" })).status).toBe(400);
  });
  it("keeps a ván private and apart from the other games", async () => {
    const round = await deal();
    expect((await complete(round.roundId, answer(round, 1), await login())).status).toBe(404);
    expect((await complete("missing", answer(round, 1))).status).toBe(404);
    const old = await http().post(`/games/rounds/${round.roundId}/complete`).set(auth).send({ durationMs: 60_000, pairs: 4, moves: 4 });
    expect(old.status).toBe(404);
    const check = await http().post(`/games/rounds/${round.roundId}/check`).set(auth).send({ index: 0, letters: ["a"] });
    expect(check.status).toBe(404);
    const memory = (await http().post("/games/rounds").set(auth).send({ game: "memory" })).body as { roundId: string };
    expect((await complete(memory.roundId, answer(round, 1))).status).toBe(404);
    expect((await http().post("/games/rounds").set(auth).send({ game: "banchu" })).status).toBe(400);
  });
});

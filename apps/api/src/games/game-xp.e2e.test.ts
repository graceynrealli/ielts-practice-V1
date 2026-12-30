import "reflect-metadata";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DEFAULT_GAME_XP_CONFIG, banChuResultSchema, gameXpConfigAdminSchema, type BanChuRound, type GameWord, type GameXpConfig, type RoundCreated } from "@ielts/shared";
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

const letter = (n: number): string => "abcdefghij"[n % 10]!;
const pool: GameWord[] = Array.from({ length: 150 }, (_, i) => ({ id: `w${i}`, word: `w${letter(Math.floor(i / 100))}${letter(Math.floor(i / 10))}${letter(i)}`, meaningVi: `nghĩa ${i}`, level: "A1" }));
const profiles: Record<string, { sub: string; email: string; name: string }> = {
  boss: { sub: "g-boss", email: "boss@example.com", name: "Boss" },
  learner: { sub: "g-learner", email: "learner@example.com", name: "Hoa" },
};

type Games = GameXpConfig["games"];
const configWith = (change: Partial<Omit<GameXpConfig, "games">> & { games?: Partial<Games> }): GameXpConfig => ({
  ...DEFAULT_GAME_XP_CONFIG,
  ...change,
  games: { ...DEFAULT_GAME_XP_CONFIG.games, ...change.games },
});
const solo = <K extends keyof Games>(game: K, rule: Games[K]["solo"]): GameXpConfig =>
  configWith({ games: { [game]: { ...DEFAULT_GAME_XP_CONFIG.games[game], solo: rule } } as Partial<Games> });

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "game-xp-lessons-"));
  writeFileSync(join(dir, `${FIXTURE_ID}.json`), JSON.stringify(fixtureLesson()));
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["LESSONS_DIR"] = dir;
  process.env["ADMIN_EMAILS"] = "boss@example.com";
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
  delete process.env["ADMIN_EMAILS"];
});

describe("configurable game XP", () => {
  let app: INestApplication;
  let cms: MemoryCmsStore;
  let store: MemoryGamesStore;
  let boss: { Authorization: string };
  let learner: { Authorization: string };

  const http = () => request(app.getHttpServer());
  const login = async (who: string): Promise<{ Authorization: string }> => {
    const res = await http().post("/auth/google").send({ idToken: who });
    return { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
  };

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-24T03:00:00Z"));
    const users = new MemoryStore();
    store = new MemoryGamesStore(pool);
    users.gameXpOf = (userId) => store.totalXp(userId);
    cms = new MemoryCmsStore(users);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(users)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(GAMES_STORE).useValue(store)
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async (t: string) => profiles[t] ?? null })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    boss = await login("boss");
    learner = await login("learner");
  });
  afterEach(async () => {
    await app.close();
    vi.useRealTimers();
  });

  const read = () => http().get("/admin/game-xp-config").set(boss);
  const put = (body: object, auth = boss) => http().put("/admin/game-xp-config").set(auth).send(body);
  const save = async (config: GameXpConfig): Promise<void> => {
    const { rowVersion } = gameXpConfigAdminSchema.parse((await read()).body);
    expect((await put({ config, rowVersion })).status).toBe(200);
  };
  const audits = () => cms.audit.filter((a) => a.action === "game_xp.config.update");
  const start = async <T>(game: string, extra: object = {}): Promise<T> => (await http().post("/games/rounds").set(learner).send({ game, ...extra })).body as T;
  const complete = async (id: string, body: object) => (await http().post(`/games/rounds/${id}/complete`).set(learner).send({ durationMs: 60_000, ...body })).body as Record<string, unknown>;
  type Search = Extract<RoundCreated, { game: "wordsearch" }>;
  const playSearch = async (level = "easy", extra: object = {}) => {
    const round = await start<Search>("wordsearch", { level });
    return { round, result: await complete(round.roundId, { foundWords: round.grid.words, ...extra }) };
  };
  const playMemory = async (pairs: number) => complete((await start<{ roundId: string }>("memory")).roundId, { pairs, moves: pairs * 2 });
  const playBanChu = async (count: number, extra: object = {}) => {
    const round = (await http().post("/games/ban-chu/rounds").set(learner)).body as BanChuRound;
    vi.setSystemTime(Date.now() + 120_000);
    const ids = round.words.slice(0, count).map((w) => w.id);
    return banChuResultSchema.parse((await http().post(`/games/ban-chu/rounds/${round.roundId}/complete`).set(learner).send({ correctWordIds: ids, seenWordIds: ids, ...extra })).body);
  };

  describe("admin", () => {
    it("needs a login and the xp.manage permission", async () => {
      expect((await http().get("/admin/game-xp-config")).status).toBe(401);
      expect((await http().put("/admin/game-xp-config").send({})).status).toBe(401);
      expect((await http().get("/admin/game-xp-config").set(learner)).status).toBe(403);
      expect((await put({ config: DEFAULT_GAME_XP_CONFIG, rowVersion: 0 }, learner)).status).toBe(403);
      expect(audits()).toHaveLength(0);
    });

    it("reads the defaults before anyone has saved", async () => {
      expect((await read()).body).toEqual({ config: DEFAULT_GAME_XP_CONFIG, rowVersion: 0, updatedBy: null, updatedAt: null });
    });

    it("names the wrong field and saves nothing", async () => {
      const bad = solo("memory", { mode: "per_word", xp: 1, every: 0, max: null });
      const res = await put({ config: bad, rowVersion: 0 });
      expect(res.status).toBe(400);
      expect((res.body as { errors: { path: string }[] }).errors.map((e) => e.path)).toContain("config.games.memory.solo.every");
      const extra = await put({ config: DEFAULT_GAME_XP_CONFIG, rowVersion: 0, more: 1 });
      expect((extra.body as { errors: { path: string }[] }).errors.map((e) => e.path)).toContain("more");
      expect((await read()).body).toMatchObject({ rowVersion: 0 });
      expect(audits()).toHaveLength(0);
    });

    it("saves once with an audit line, and not again when nothing changes", async () => {
      const next = configWith({ dailyCap: 30 });
      const saved = await put({ config: next, rowVersion: 0 });
      expect(saved.body).toMatchObject({ config: next, rowVersion: 1 });
      expect((await put({ config: next, rowVersion: 0 })).body).toMatchObject({ rowVersion: 1 });
      expect(audits()).toHaveLength(1);
      expect(audits()[0]).toMatchObject({ entity: "game_xp_config", entityId: "1", detail: { old: DEFAULT_GAME_XP_CONFIG, new: next } });
    });

    it("answers 409 with the newer config when the version is stale", async () => {
      await save(configWith({ dailyCap: 30 }));
      const res = await put({ config: configWith({ dailyCap: 40 }), rowVersion: 0 });
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ rowVersion: 1, config: { dailyCap: 30 } });
    });
  });

  describe("a ván", () => {
    it("uses the config saved before it ends, and keeps what an earlier ván got", async () => {
      const first = await playSearch();
      expect(first.result).toMatchObject({ xpAwarded: 5, dailyCap: 20 });
      await save(solo("wordsearch", { mode: "per_word", xp: 3, every: 2, max: null }));
      expect((await playSearch()).result).toMatchObject({ xpEarned: 6, xpAwarded: 6, dailyXpToday: 11 });
      expect(await complete(first.round.roundId, { foundWords: first.round.grid.words })).toMatchObject({ xpAwarded: 5 });
    });

    it("never reports more than a lowered cap, and pays nothing above it", async () => {
      await playSearch();
      await save(configWith({ dailyCap: 3 }));
      expect((await playSearch()).result).toMatchObject({ xpEarned: 5, xpAwarded: 0, dailyXpToday: 3, dailyCap: 3 });
    });

    it("pays Tìm từ by the level the server dealt, whatever the client says", async () => {
      await save(solo("wordsearch", { mode: "per_level", levels: { easy: 1, mid: 7, hard: 9 } }));
      expect((await playSearch("mid", { level: "hard" })).result).toMatchObject({ xpAwarded: 7 });
    });

    it("pays Lật thẻ per board cleared, and per ván only once it counts", async () => {
      await save(solo("memory", { mode: "per_level", boards: [2, 3, 4, 5, 6] }));
      expect(await playMemory(12)).toMatchObject({ xpAwarded: 5 });
      await save(solo("memory", { mode: "per_round", xp: 9 }));
      expect(await playMemory(4)).toMatchObject({ xpAwarded: 9 });
      expect(await playMemory(3)).toMatchObject({ xpAwarded: 0, reason: "incomplete" });
    });

    it("pays Bắn chữ per ván from 5 words", async () => {
      await save(solo("banchu", { mode: "per_round", xp: 7 }));
      const fresh = { supportsConfiguredXp: true };
      expect((await playBanChu(4, fresh)).xpAwarded).toBe(0);
      expect(await playBanChu(5, fresh)).toMatchObject({ xpAwarded: 7, xpMaxPerRound: 7 });
    });

    it("cuts the Bắn chữ answer to 8 XP for a client that cannot read more, while keeping it all", async () => {
      await save(configWith({ dailyCap: 100, games: { banchu: { solo: { mode: "per_word", xp: 1, every: 1, max: null } } } }));
      expect(await playBanChu(12)).toMatchObject({ xpEarned: 8, xpAwarded: 8, xpMaxPerRound: 8, dailyXpToday: 12 });
      expect(await playBanChu(12, { supportsConfiguredXp: true })).toMatchObject({ xpEarned: 12, xpAwarded: 12, xpMaxPerRound: 1000, dailyXpToday: 24 });
    });
  });

  describe("the first ván of the day", () => {
    const firstWin = async () => (await http().get("/games/first-win").set(learner)).body as { xp: number; claimed: boolean };

    it("needs a login and says what is left to win", async () => {
      expect((await http().get("/games/first-win")).status).toBe(401);
      expect(await firstWin()).toEqual({ xp: 5, claimed: false });
    });

    it("pays a bonus once a day across games, and a resend says the same", async () => {
      const first = await playSearch();
      expect(first.result).toMatchObject({ xpAwarded: 5, xpBonus: 5, dailyXpToday: 5, capReached: false });
      expect(await firstWin()).toEqual({ xp: 5, claimed: true });
      expect(await playMemory(6)).toMatchObject({ xpBonus: 0 });
      expect((await playBanChu(6)).xpBonus).toBe(0);
      expect(await complete(first.round.roundId, { foundWords: first.round.grid.words })).toMatchObject({ xpAwarded: 5, xpBonus: 5 });
    });

    it("is not used up by a ván that does not qualify, and ignores what the client claims", async () => {
      expect(await playMemory(3)).toMatchObject({ xpBonus: 0, reason: "incomplete" });
      expect((await playSearch("easy", { durationMs: 200 })).result).toMatchObject({ xpBonus: 0, reason: "too_fast" });
      expect((await playBanChu(4)).xpBonus).toBe(0);
      expect(await firstWin()).toMatchObject({ claimed: false });
      expect((await playBanChu(5, { xpBonus: 999 })).xpBonus).toBe(5);
    });

    it("comes back at midnight in Vietnam, whatever time zone the client sends", async () => {
      vi.setSystemTime(new Date("2026-12-24T16:30:00Z"));
      learner = await login("learner");
      await playSearch();
      expect((await playSearch("easy", { tzOffsetMinutes: -600 })).result).toMatchObject({ xpBonus: 0 });
      vi.setSystemTime(new Date("2026-12-24T17:00:00Z"));
      learner = await login("learner");
      expect((await playSearch()).result).toMatchObject({ xpBonus: 5 });
    });

    it("is paid outside a full cap by default", async () => {
      await save(configWith({ dailyCap: 0 }));
      expect((await playSearch()).result).toMatchObject({ xpAwarded: 0, xpBonus: 5, dailyXpToday: 0, capReached: true });
    });

    it("can count toward the cap, cut to what is left", async () => {
      await save(configWith({ dailyCap: 7, firstWin: { xp: 5, countsTowardCap: true } }));
      expect((await playSearch()).result).toMatchObject({ xpAwarded: 5, xpBonus: 2, dailyXpToday: 7, capReached: true });
      expect((await playSearch()).result).toMatchObject({ xpAwarded: 0, xpBonus: 0, dailyXpToday: 7 });
    });

    it("pays nothing while set to 0, and pays the next ván once switched on", async () => {
      await save(configWith({ firstWin: { xp: 0, countsTowardCap: false } }));
      expect((await playSearch()).result).toMatchObject({ xpBonus: 0 });
      expect(await firstWin()).toEqual({ xp: 0, claimed: false });
      await save(DEFAULT_GAME_XP_CONFIG);
      expect((await playSearch()).result).toMatchObject({ xpBonus: 5 });
    });
  });

  describe("total XP", () => {
    const stats = async () => (await http().get("/me/stats").set(learner)).body as { totalXp: number; gameXp: number; xpByDifficulty: { easy: number; medium: number; hard: number } };

    it("counts game XP and bonuses, inside the cap or not, and keeps the levels for lessons", async () => {
      expect(await stats()).toMatchObject({ totalXp: 0, gameXp: 0 });
      await playSearch();
      await save(configWith({ dailyCap: 7, firstWin: { xp: 5, countsTowardCap: false } }));
      await playSearch();
      expect(await stats()).toMatchObject({ totalXp: 12, gameXp: 12, xpByDifficulty: { easy: 0, medium: 0, hard: 0 } });
    });

    it("is what a lesson attempt answers with too", async () => {
      await playSearch();
      const res = await http().post("/me/attempts").set(learner).send({ lessonId: FIXTURE_ID, answers: {}, score: 1 });
      expect(res.body).toMatchObject({ totalXp: 10 });
    });

    it("keeps what old ván gave when the config changes", async () => {
      await playSearch();
      await save(solo("wordsearch", { mode: "per_round", xp: 900 }));
      expect((await stats()).gameXp).toBe(10);
    });
  });
});

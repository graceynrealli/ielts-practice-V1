import "reflect-metadata";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Difficulty, Lesson } from "@ielts/shared";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { MemoryStore } from "../store/memory-store";
import { PrismaStore } from "../store/prisma-store";
import { STORE, type Store } from "../store/store";
import { correctAnswers, fixtureLesson, FIXTURE_ID } from "../test-support/lesson-fixture";

const demo = fixtureLesson();
const NO_HARD_ID = "x1-02-nohard";
const noHard: Lesson = { ...demo, id: NO_HARD_ID, slug: "nohard", order: 2, exercises: demo.exercises.filter((e) => e.difficulty === "easy") };

let dir: string;
let counter = 0;

const build = async (store: Store): Promise<INestApplication> => {
  const profile = { sub: `g-xp-${Date.now()}-${(counter += 1)}`, email: `xp${counter}@example.com`, name: "Hoa" };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(STORE).useValue(store)
    .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(store instanceof MemoryStore ? store : undefined))
    .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async () => profile })
    .compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return app;
};

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "xp-lessons-"));
  writeFileSync(join(dir, `${FIXTURE_ID}.json`), JSON.stringify(demo));
  writeFileSync(join(dir, `${NO_HARD_ID}.json`), JSON.stringify(noHard));
  process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
  process.env["GOOGLE_CLIENT_ID"] = "test-client";
  process.env["LESSONS_DIR"] = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const suite = (name: string, makeStore: () => Store, cleanup: (store: Store) => Promise<void>, concurrency: number) =>
  describe(name, () => {
    let app: INestApplication;
    let store: Store;
    let auth: { Authorization: string };

    beforeEach(async () => {
      store = makeStore();
      app = await build(store);
      const res = await request(app.getHttpServer()).post("/auth/google").send({ idToken: "x" });
      auth = { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
    });
    afterEach(async () => {
      await app.close();
      await cleanup(store);
    });

    const http = () => request(app.getHttpServer());
    const attempt = (body: Record<string, unknown>) => http().post("/me/attempts").set(auth).send({ lessonId: FIXTURE_ID, score: 100, answers: {}, ...body });
    const pass = (difficulty: Difficulty, extra: Record<string, unknown> = {}) =>
      attempt({ difficulty, passed: true, answers: correctAnswers(demo, difficulty), ...extra });
    const stats = async () => (await http().get("/me/stats").set(auth)).body as { totalXp: number; xpByDifficulty: Record<Difficulty, number> };

    it("awards the XP of the level once, on the first full pass, and reports the total", async () => {
      const first = await pass("easy");
      expect(first.status).toBe(201);
      expect(first.body).toMatchObject({ xpAwarded: 10, firstPass: true, totalXp: 10 });
      const again = await pass("easy");
      expect(again.body).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 10 });
      expect(await stats()).toMatchObject({ totalXp: 10, xpByDifficulty: { easy: 10, medium: 0, hard: 0 } });
    });

    it("does not trust the client's `passed`: wrong answers never earn XP", async () => {
      const wrong = await attempt({ difficulty: "easy", passed: true, score: 100, answers: { "0:0": { value: "nope", correct: true }, "0:1": { value: "nope", correct: true } } });
      expect(wrong.status).toBe(201);
      expect(wrong.body).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 0 });
      const none = await attempt({ difficulty: "hard", passed: true, score: 100, answers: {} });
      expect(none.body).toMatchObject({ xpAwarded: 0, firstPass: false });
      const progress = (await http().get("/me/progress").set(auth)).body as unknown[];
      expect(progress).toEqual([]);
      // the pair is still open: a real pass afterwards pays
      expect((await pass("easy")).body).toMatchObject({ xpAwarded: 10, firstPass: true });
    });

    it("lets a client lower its own result: passed false with right answers gives nothing", async () => {
      expect((await pass("easy", { passed: false })).body).toMatchObject({ xpAwarded: 0, firstPass: false });
    });

    it("never awards for retry mode and never changes the level", async () => {
      const retry = await pass("easy", { mode: "retry" });
      expect(retry.body).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 0 });
      await http().put(`/me/progress/${FIXTURE_ID}`).set(auth).send({ status: "in_progress" });
      const entry = ((await http().get("/me/progress").set(auth)).body as { levels: unknown[] }[])[0];
      expect(entry?.levels).toEqual([]);
      expect((await pass("easy", { mode: "full" })).body).toMatchObject({ xpAwarded: 10, firstPass: true });
    });

    it("an attempt that is not a pass keeps the level attempted and gives no XP, a retry after passing gives none", async () => {
      expect((await attempt({ difficulty: "easy", passed: false, score: 50, answers: {} })).body).toMatchObject({ xpAwarded: 0 });
      await http().put(`/me/progress/${FIXTURE_ID}`).set(auth).send({ status: "in_progress" });
      const levels = ((await http().get("/me/progress").set(auth)).body as { levels: { difficulty: string; status: string; bestScore: number }[] }[])[0]?.levels;
      expect(levels).toEqual([{ difficulty: "easy", status: "attempted", bestScore: 50 }]);
      expect((await pass("easy")).body).toMatchObject({ xpAwarded: 10 });
      expect((await attempt({ difficulty: "easy", passed: false, score: 10 })).body).toMatchObject({ xpAwarded: 0, firstPass: false });
      const after = ((await http().get("/me/progress").set(auth)).body as { levels: { status: string; bestScore: number }[] }[])[0]?.levels;
      expect(after).toEqual([{ difficulty: "easy", status: "passed", bestScore: 100 }]);
    });

    it("a changed config applies to later passes only; earlier XP and attempts keep their number", async () => {
      await pass("easy");
      expect(await store.getXpConfig()).toMatchObject({ easy: 10 });
      await setConfig({ easy: 15, medium: 25, hard: 99 });
      const hard = await pass("hard");
      expect(hard.body).toMatchObject({ xpAwarded: 99, totalXp: 109 });
      expect(await stats()).toMatchObject({ totalXp: 109, xpByDifficulty: { easy: 10, medium: 0, hard: 99 } });
      const list = (await http().get("/me/attempts").set(auth)).body as { difficulty: string; xpAwarded: number }[];
      expect(list.map((a) => [a.difficulty, a.xpAwarded]).sort()).toEqual([["easy", 10], ["hard", 99]]);
      expect((await pass("easy")).body).toMatchObject({ xpAwarded: 0 });
    });

    it("a level at XP 0 still counts as passed and cannot be paid later", async () => {
      await setConfig({ easy: 0, medium: 20, hard: 30 });
      expect((await pass("easy")).body).toMatchObject({ xpAwarded: 0, firstPass: true, totalXp: 0 });
      await setConfig({ easy: 40, medium: 20, hard: 30 });
      expect((await pass("easy")).body).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 0 });
    });

    it("resending the same clientAttemptId returns the stored result and awards nothing more", async () => {
      const clientAttemptId = "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c44";
      const a = await pass("easy", { clientAttemptId });
      await setConfig({ easy: 500, medium: 20, hard: 30 });
      const b = await pass("easy", { clientAttemptId });
      expect(b.body).toEqual(a.body);
      expect((await http().get("/me/attempts").set(auth)).body).toHaveLength(1);
      expect((await stats()).totalXp).toBe(10);
    });

    it("an old client without difficulty still gets 201 and no XP", async () => {
      const res = await http().post("/me/attempts").set(auth).send({ lessonId: FIXTURE_ID, answers: { "0:0": { value: "am", correct: true } }, score: 100 });
      expect(res.status).toBe(201);
      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 0 });
      const [row] = (await http().get("/me/attempts").set(auth)).body as { difficulty: unknown; xpAwarded: number }[];
      expect(row).toMatchObject({ difficulty: null, xpAwarded: 0 });
    });

    it("a difficulty with only open items takes the client's passed (Q4)", async () => {
      const open = await attempt({ difficulty: "medium", passed: true, score: 0, answers: correctAnswers(demo, "medium") });
      expect(open.body).toMatchObject({ xpAwarded: 20, firstPass: true });
      const notPassed = await attempt({ difficulty: "medium", score: 0, answers: {} });
      expect(notPassed.body).toMatchObject({ xpAwarded: 0, firstPass: false });
    });

    it("a difficulty that vanished from the lesson is stored with 201, XP 0 and no level", async () => {
      const res = await http().post("/me/attempts").set(auth).send({ lessonId: NO_HARD_ID, difficulty: "hard", passed: true, score: 100, answers: {} });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 0 });
      await http().put(`/me/progress/${NO_HARD_ID}`).set(auth).send({ status: "in_progress" });
      expect(((await http().get("/me/progress").set(auth)).body as { levels: unknown[] }[])[0]?.levels).toEqual([]);
    });

    it("pays once when many requests pass the same pair at the same time", async () => {
      const results = await Promise.all(Array.from({ length: concurrency }, () => pass("easy")));
      expect(results.every((r) => r.status === 201)).toBe(true);
      expect(results.filter((r) => (r.body as { firstPass: boolean }).firstPass)).toHaveLength(1);
      expect(results.reduce((sum, r) => sum + (r.body as { xpAwarded: number }).xpAwarded, 0)).toBe(10);
      expect((await stats()).totalXp).toBe(10);
    });

    it("pays once when a full pass and a guest merge of the same pair race", async () => {
      const [a, b] = await Promise.all([
        pass("hard"),
        http().put(`/me/progress/${FIXTURE_ID}`).set(auth).send({ status: "completed", score: 100, levels: [{ difficulty: "hard", status: "passed", score: 100 }] }),
      ]);
      const paid = (a.body as { xpAwarded: number }).xpAwarded + (b.body as { xpAwarded: number }).xpAwarded;
      expect(paid).toBe(30);
      expect((await stats()).totalXp).toBe(30);
    });

    it("rejects an unknown difficulty, mode or lesson", async () => {
      expect((await attempt({ difficulty: "extreme" })).status).toBe(400);
      expect((await attempt({ difficulty: "easy", mode: "other" })).status).toBe(400);
      expect((await attempt({ lessonId: "nope", difficulty: "easy" })).status).toBe(404);
    });

    it("serves GET /xp-config without a token, cacheable for 30 seconds, no rowVersion", async () => {
      const res = await http().get("/xp-config");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ easy: 10, medium: 20, hard: 30 });
      expect(res.headers["cache-control"]).toBe("public, max-age=30");
      await setConfig({ easy: 11, medium: 22, hard: 33 });
      expect((await http().get("/xp-config")).body).toEqual({ easy: 11, medium: 22, hard: 33 });
    });

    it("requires a signed-in user", async () => {
      expect((await http().post("/me/attempts").send({ lessonId: FIXTURE_ID, answers: {}, score: 1 })).status).toBe(401);
      expect((await http().get("/me/stats")).status).toBe(401);
    });

    describe("PUT /me/progress with levels (guest merge)", () => {
      const put = (body: Record<string, unknown>) => http().put(`/me/progress/${FIXTURE_ID}`).set(auth).send(body);

      it("pays at the current config once per pair, and repeating the request changes nothing", async () => {
        const body = { status: "completed", score: 100, levels: [{ difficulty: "easy", status: "passed", score: 100 }, { difficulty: "medium", status: "passed", score: 0 }, { difficulty: "hard", status: "attempted", score: 40 }] };
        const first = await put(body);
        expect(first.status).toBe(200);
        expect(first.body).toMatchObject({ xpAwarded: 30, highestDifficulty: "medium" });
        expect(first.body.levels).toEqual([
          { difficulty: "easy", status: "passed", bestScore: 100 },
          { difficulty: "medium", status: "passed", bestScore: 0 },
          { difficulty: "hard", status: "attempted", bestScore: 40 },
        ]);
        const second = await put(body);
        expect(second.body).toMatchObject({ xpAwarded: 0, highestDifficulty: "medium" });
        expect((await stats()).totalXp).toBe(30);
      });

      it("ignores a difficulty the lesson does not have, and never lowers the highest", async () => {
        const res = await http().put(`/me/progress/${NO_HARD_ID}`).set(auth).send({ status: "completed", difficulty: "hard", levels: [{ difficulty: "hard", status: "passed" }, { difficulty: "easy", status: "passed" }] });
        expect(res.body).toMatchObject({ xpAwarded: 10, highestDifficulty: "easy" });
        expect((await http().put(`/me/progress/${NO_HARD_ID}`).set(auth).send({ status: "completed", difficulty: "hard" })).body.highestDifficulty).toBe("easy");
        await put({ status: "completed", difficulty: "hard" });
        expect((await put({ status: "completed", difficulty: "easy" })).body.highestDifficulty).toBe("hard");
      });

      it("an attempted entry never overwrites what the server already has, and a pass upgrades it", async () => {
        await pass("easy");
        const res = await put({ status: "in_progress", levels: [{ difficulty: "easy", status: "attempted", score: 10 }] });
        expect(res.body.levels).toEqual([{ difficulty: "easy", status: "passed", bestScore: 100 }]);
        await attempt({ difficulty: "hard", passed: false, score: 20 });
        const up = await put({ status: "completed", levels: [{ difficulty: "hard", status: "passed", score: 80 }] });
        expect(up.body).toMatchObject({ xpAwarded: 30 });
      });

      it("takes no XP amount from the client", async () => {
        const res = await put({ status: "completed", xpAwarded: 9999, levels: [{ difficulty: "easy", status: "passed", xp: 9999 }] });
        expect(res.body.xpAwarded).toBe(10);
        expect((await stats()).totalXp).toBe(10);
      });

      it("rejects more than three entries, a bad difficulty and a score above 100", async () => {
        const e = { difficulty: "easy", status: "passed" };
        expect((await put({ status: "completed", levels: [e, e, e, e] })).status).toBe(400);
        expect((await put({ status: "completed", levels: [{ difficulty: "x", status: "passed" }] })).status).toBe(400);
        expect((await put({ status: "completed", levels: [{ ...e, score: 101 }] })).status).toBe(400);
      });

      it("keeps one user's XP away from another", async () => {
        await pass("easy");
        const other = await build(makeStore());
        try {
          const login = await request(other.getHttpServer()).post("/auth/google").send({ idToken: "y" });
          const token = (login.body as { accessToken: string }).accessToken;
          const res = await request(other.getHttpServer()).get("/me/stats").set({ Authorization: `Bearer ${token}` });
          expect(res.body.totalXp).toBe(0);
        } finally {
          await other.close();
        }
      });
    });

    const setConfig = async (values: { easy: number; medium: number; hard: number }): Promise<void> => {
      await applyConfig(store, values);
    };
  });

const applyConfig = async (store: Store, values: { easy: number; medium: number; hard: number }): Promise<void> => {
  if (store instanceof MemoryStore) {
    store.xpConfig = { ...store.xpConfig, ...values, rowVersion: store.xpConfig.rowVersion + 1 };
    return;
  }
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  try {
    await db.xpConfig.update({ where: { id: 1 }, data: { easyXp: values.easy, mediumXp: values.medium, hardXp: values.hard } });
  } finally {
    await db.$disconnect();
  }
};

suite("me xp (memory store)", () => new MemoryStore(), async () => undefined, 6);

describe.skipIf(!process.env["DATABASE_URL"])("me xp over HTTP (postgres)", () => {
  // The database is shared by the suite below; put the default XP back after each test.
  const stores: PrismaStore[] = [];
  suite(
    "me xp (postgres store)",
    () => {
      const store = new PrismaStore();
      stores.push(store);
      return store;
    },
    async (store) => {
      await applyConfig(store, { easy: 10, medium: 20, hard: 30 });
      await (store as PrismaStore).onModuleDestroy();
    },
    8,
  );
});

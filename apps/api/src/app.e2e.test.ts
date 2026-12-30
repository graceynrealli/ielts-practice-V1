import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AppModule } from "./app.module";
import { GOOGLE_VERIFIER } from "./auth/google-verifier";
import { MemoryCmsStore } from "./cms/memory-cms-store";
import { CMS_STORE } from "./cms/cms-store";
import { MemoryStore } from "./store/memory-store";
import { STORE } from "./store/store";

const lessonsDir = join(__dirname, "../../../content/lessons");
const LESSON_ID = "a1-05-so-huu";

const fakeGoogle = {
  verify: async (token: string) =>
    token === "good-token" ? { sub: "google-123", email: "hoa@example.com", name: "Hoa" } : null,
};

describe("api", () => {
  let app: INestApplication;
  let store: MemoryStore;

  beforeAll(() => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = lessonsDir;
  });

  beforeEach(async () => {
    store = new MemoryStore();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(store))
      .overrideProvider(GOOGLE_VERIFIER).useValue(fakeGoogle)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  const login = async () => {
    const res = await request(app.getHttpServer()).post("/auth/google").send({ idToken: "good-token" });
    return res.body as { accessToken: string; refreshToken: string };
  };

  describe("auth", () => {
    it("logs in with a valid Google token and creates the user once", async () => {
      await login();
      await login();
      expect(store.users.size).toBe(1);
    });

    it("rejects an invalid Google token", async () => {
      const res = await request(app.getHttpServer()).post("/auth/google").send({ idToken: "bad" });
      expect(res.status).toBe(401);
    });

    it("rejects a malformed body", async () => {
      const res = await request(app.getHttpServer()).post("/auth/google").send({});
      expect(res.status).toBe(400);
    });

    it("rotates refresh tokens and refuses reuse", async () => {
      const first = await login();
      const second = await request(app.getHttpServer()).post("/auth/refresh").send({ refreshToken: first.refreshToken });
      expect(second.status).toBe(200);
      expect(second.body.refreshToken).not.toBe(first.refreshToken);
      const reuse = await request(app.getHttpServer()).post("/auth/refresh").send({ refreshToken: first.refreshToken });
      expect(reuse.status).toBe(401);
    });
  });

  describe("logout and /me", () => {
    it("revokes the refresh token so refresh returns 401", async () => {
      const t = await login();
      const out = await request(app.getHttpServer()).post("/auth/logout").send({ refreshToken: t.refreshToken });
      expect(out.status).toBe(204);
      const res = await request(app.getHttpServer()).post("/auth/refresh").send({ refreshToken: t.refreshToken });
      expect(res.status).toBe(401);
    });

    it("is idempotent and returns 204 for unknown tokens", async () => {
      const t = await login();
      for (const refreshToken of [t.refreshToken, t.refreshToken, "never-issued"]) {
        const res = await request(app.getHttpServer()).post("/auth/logout").send({ refreshToken });
        expect(res.status).toBe(204);
      }
    });

    it("rejects a logout body without refreshToken", async () => {
      const res = await request(app.getHttpServer()).post("/auth/logout").send({});
      expect(res.status).toBe(400);
    });

    it("GET /me needs a token and returns the profile", async () => {
      expect((await request(app.getHttpServer()).get("/me")).status).toBe(401);
      const t = await login();
      const res = await request(app.getHttpServer()).get("/me").set("Authorization", `Bearer ${t.accessToken}`);
      expect(res.status).toBe(200);
      expect(Object.keys(res.body as object).sort()).toEqual(["email", "id", "name"]);
    });
  });

  describe("mock auth", () => {
    it("is hidden (404) unless AUTH_MOCK=true", async () => {
      expect((await request(app.getHttpServer()).post("/auth/mock")).status).toBe(404);
    });

    it("logs in a demo user with sample progress when enabled", async () => {
      process.env["AUTH_MOCK"] = "true";
      try {
        const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
          .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(new MemoryCmsStore(store))
          .overrideProvider(GOOGLE_VERIFIER).useValue(fakeGoogle)
          .compile();
        const mockApp = moduleRef.createNestApplication();
        await mockApp.init();
        const res = await request(mockApp.getHttpServer()).post("/auth/mock");
        expect(res.status).toBe(200);
        const progress = await request(mockApp.getHttpServer()).get("/me/progress").set("Authorization", `Bearer ${res.body.accessToken}`);
        expect(progress.body).toHaveLength(1);
        await request(mockApp.getHttpServer()).post("/auth/mock");
        expect(store.users.size).toBe(1);
        await mockApp.close();
      } finally {
        delete process.env["AUTH_MOCK"];
      }
    });
  });

  describe("content", () => {
    it("returns a roadmap grouped by level", async () => {
      const res = await request(app.getHttpServer()).get("/roadmap?track=grammar");
      expect(res.status).toBe(200);
      expect(res.body.levels[0].level).toBe("A1");
      const a1 = res.body.levels[0].lessons as { slug: string; order: number }[];
      expect(a1.map((l) => l.slug)).toContain("so-huu");
      expect(a1.map((l) => l.order)).toEqual([...a1.map((l) => l.order)].sort((x, y) => x - y));
    });

    it("lists every seeded lesson by level, in lesson order", async () => {
      const res = await request(app.getHttpServer()).get("/roadmap?track=grammar");
      const levels = res.body.levels as { level: string; lessons: { slug: string; order: number }[] }[];
      const a1 = levels.find((l) => l.level === "A1")?.lessons ?? [];
      const a2 = levels.find((l) => l.level === "A2")?.lessons ?? [];
      const orderOf = (level: string): number[] =>
        readdirSync(lessonsDir)
          .filter((f) => f.endsWith(".json"))
          .map((f) => JSON.parse(readFileSync(join(lessonsDir, f), "utf8")) as { level: string; order: number })
          .filter((l) => l.level === level)
          .map((l) => l.order)
          .sort((a, b) => a - b);
      expect(a1.map((l) => l.order)).toEqual(orderOf("A1"));
      expect(a2.map((l) => l.order)).toEqual(orderOf("A2"));
    });

    it("returns an empty IELTS roadmap and rejects an unknown track", async () => {
      expect((await request(app.getHttpServer()).get("/roadmap?track=ielts")).body.levels).toEqual([]);
      expect((await request(app.getHttpServer()).get("/roadmap?track=toeic")).status).toBe(400);
    });

    it("returns a lesson by slug and 404 for unknown", async () => {
      expect((await request(app.getHttpServer()).get("/lessons/so-huu")).body.id).toBe(LESSON_ID);
      expect((await request(app.getHttpServer()).get("/lessons/nope")).status).toBe(404);
    });
  });

  describe("progress", () => {
    it("requires authentication", async () => {
      expect((await request(app.getHttpServer()).get("/me/progress")).status).toBe(401);
      const bad = await request(app.getHttpServer()).get("/me/progress").set("Authorization", "Bearer garbage");
      expect(bad.status).toBe(401);
    });

    it("saves and lists progress for the current user only", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      const put = await request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set(auth).send({ status: "completed", score: 40 });
      expect(put.status).toBe(200);
      const list = await request(app.getHttpServer()).get("/me/progress").set(auth);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({ lessonId: LESSON_ID, status: "completed", score: 40 });
    });

    it("rejects unknown lessons and bad bodies", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      expect((await request(app.getHttpServer()).put("/me/progress/nope").set(auth).send({ status: "completed" })).status).toBe(404);
      expect((await request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set(auth).send({ status: "bogus" })).status).toBe(400);
    });

    it("rejects score above 100", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      expect((await request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set(auth).send({ status: "completed", score: 101 })).status).toBe(400);
      const res = await request(app.getHttpServer()).post("/me/attempts").set(auth).send({ lessonId: LESSON_ID, answers: {}, score: 101 });
      expect(res.status).toBe(400);
    });

    it("never lowers completed back to in_progress", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      await request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set(auth).send({ status: "completed", score: 50 });
      const res = await request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set(auth).send({ status: "in_progress" });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: "completed", score: 50 });
    });

    it("keeps the max score and ignores a missing score", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      const put = (body: object) => request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set(auth).send(body);
      expect((await put({ status: "in_progress", score: 60 })).body.score).toBe(60);
      expect((await put({ status: "in_progress", score: 40 })).body.score).toBe(60);
      expect((await put({ status: "in_progress" })).body.score).toBe(60);
      const up = await put({ status: "completed", score: 90 });
      expect(up.body).toMatchObject({ status: "completed", score: 90 });
      const list = await request(app.getHttpServer()).get("/me/progress").set(auth);
      expect(list.body[0]).toMatchObject({ status: "completed", score: 90 });
    });

    it("rejects answers larger than 64 KB with 413 and accepts small ones", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      const big = { "0:0": { value: "x".repeat(70 * 1024), correct: true } };
      const res = await request(app.getHttpServer()).post("/me/attempts").set(auth).send({ lessonId: LESSON_ID, answers: big, score: 10 });
      expect(res.status).toBe(413);
      expect(store.attempts).toHaveLength(0);
      const ok = { "0:0": { value: "x".repeat(60 * 1024), correct: true } };
      expect((await request(app.getHttpServer()).post("/me/attempts").set(auth).send({ lessonId: LESSON_ID, answers: ok, score: 10 })).status).toBe(201);
    });

    it("returns the same attempt for a repeated clientAttemptId", async () => {
      const { accessToken } = await login();
      const auth = { Authorization: `Bearer ${accessToken}` };
      const body = { lessonId: LESSON_ID, answers: {}, score: 10, clientAttemptId: "7b1f3c52-0a3e-4a43-9b7e-2f6f4f0d9c11" };
      const a = await request(app.getHttpServer()).post("/me/attempts").set(auth).send(body);
      const b = await request(app.getHttpServer()).post("/me/attempts").set(auth).send(body);
      expect(a.status).toBe(201);
      expect(b.status).toBe(201);
      expect(b.body.id).toBe(a.body.id);
      expect(store.attempts).toHaveLength(1);
      const bad = await request(app.getHttpServer()).post("/me/attempts").set(auth).send({ ...body, clientAttemptId: "not-a-uuid" });
      expect(bad.status).toBe(400);
    });

    it("records an attempt", async () => {
      const { accessToken } = await login();
      const res = await request(app.getHttpServer())
        .post("/me/attempts").set({ Authorization: `Bearer ${accessToken}` })
        .send({ lessonId: LESSON_ID, answers: { "1_0": 1 }, score: 30 });
      expect(res.status).toBe(201);
      expect(store.attempts).toHaveLength(1);
    });

    describe("attempts and stats", () => {
      const getAs = (path: string, token?: string) => {
        const req = request(app.getHttpServer()).get(path);
        return token ? req.set({ Authorization: `Bearer ${token}` }) : req;
      };

      it("requires a token", async () => {
        expect((await getAs("/me/attempts")).status).toBe(401);
        expect((await getAs("/me/stats")).status).toBe(401);
      });

      it("returns empty list and zero stats for a new user", async () => {
        const { accessToken } = await login();
        const list = await getAs("/me/attempts", accessToken);
        expect(list.status).toBe(200);
        expect(list.body).toEqual([]);
        const stats = await getAs("/me/stats", accessToken);
        expect(stats.body).toEqual({ currentStreakDays: 0, longestStreakDays: 0, completedLessons: 0, attemptsCount: 0, totalXp: 0, gameXp: 0, xpByDifficulty: { easy: 0, medium: 0, hard: 0 } });
      });

      it("lists newest first, filters, limits and never leaks other users", async () => {
        const { accessToken } = await login();
        const me = (await getAs("/me", accessToken)).body as { id: string };
        const post = (score: number, lessonId = LESSON_ID) =>
          request(app.getHttpServer()).post("/me/attempts").set({ Authorization: `Bearer ${accessToken}` }).send({ lessonId, answers: {}, score });
        await post(10);
        await post(20);
        await post(30);
        store.attempts[0]!.createdAt = new Date(Date.now() - 3000);
        store.attempts[1]!.createdAt = new Date(Date.now() - 2000);
        store.attempts[2]!.createdAt = new Date(Date.now() - 1000);
        store.attempts.push({ id: "other", userId: "someone-else", lessonId: LESSON_ID, score: 99, createdAt: new Date(), difficulty: null, mode: null, passed: null, xpAwarded: 0, firstPass: false });

        const list = await getAs("/me/attempts", accessToken);
        expect(list.body.map((a: { score: number }) => a.score)).toEqual([30, 20, 10]);
        expect(JSON.stringify(list.body)).not.toContain("other");
        expect(list.body[0]).not.toHaveProperty("answers");
        expect(me.id).not.toBe("someone-else");

        expect((await getAs("/me/attempts?limit=2", accessToken)).body).toHaveLength(2);
        expect((await getAs("/me/attempts?lessonId=unknown", accessToken)).body).toEqual([]);
        expect((await getAs(`/me/attempts?lessonId=${LESSON_ID}`, accessToken)).body).toHaveLength(3);
        for (const bad of ["limit=0", "limit=51", "limit=abc"]) {
          expect((await getAs(`/me/attempts?${bad}`, accessToken)).status).toBe(400);
        }
        const stats = await getAs("/me/stats", accessToken);
        expect(stats.body).toMatchObject({ attemptsCount: 3, currentStreakDays: 1, longestStreakDays: 1 });
        expect((await getAs("/me/stats?tzOffsetMinutes=900", accessToken)).status).toBe(400);
        expect((await getAs("/me/stats?tzOffsetMinutes=0", accessToken)).status).toBe(200);
      });

      it("counts completed lessons", async () => {
        const { accessToken } = await login();
        await request(app.getHttpServer()).put(`/me/progress/${LESSON_ID}`).set({ Authorization: `Bearer ${accessToken}` }).send({ status: "completed", score: 80 });
        expect((await getAs("/me/stats", accessToken)).body.completedLessons).toBe(1);
      });
    });
  });
});

import "reflect-metadata";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { configureBodyParser } from "../body-parser";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { PROGRAM_STORE } from "../programs/program-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { MemoryStatsStore } from "./memory-stats-store";
import { STATS_STORE } from "./stats-store";

const lessonsDir = join(__dirname, "../../../../content/lessons");
const profiles: Record<string, { sub: string; email: string; name: string }> = {
  boss: { sub: "g-boss", email: "boss@example.com", name: "Boss" },
  linh: { sub: "g-linh", email: "linh@example.com", name: "Linh" },
};

describe("GET /admin/overview", () => {
  let app: INestApplication;
  let stats: MemoryStatsStore;

  beforeEach(async () => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = lessonsDir;
    process.env["ADMIN_EMAILS"] = "boss@example.com";
    const store = new MemoryStore();
    const cms = new MemoryCmsStore(store);
    stats = new MemoryStatsStore({
      learners: [{ userId: "u1", name: "An", isAdmin: true }],
      activity: [],
      xpEvents: [],
      attempts: [],
      publishedAt: [],
      content: { lessons: { published: 1, draft: 0, inReview: 0 }, vocab: { published: 0, draft: 0 }, coverage: [] },
    });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(PROGRAM_STORE).useValue(cms.programs)
      .overrideProvider(STATS_STORE).useValue(stats)
      .overrideProvider(GOOGLE_VERIFIER).useValue({ verify: async (token: string) => profiles[token] ?? null })
      .compile();
    const nest = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
    configureBodyParser(nest);
    app = nest;
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    delete process.env["ADMIN_EMAILS"];
  });

  const http = () => request(app.getHttpServer());
  const login = async (who: string): Promise<{ Authorization: string }> => {
    const res = await http().post("/auth/google").send({ idToken: who });
    return { Authorization: `Bearer ${(res.body as { accessToken: string }).accessToken}` };
  };

  it("needs a login (401) and the stats.read permission (403) (AC1)", async () => {
    expect((await http().get("/admin/overview")).status).toBe(401);
    expect((await http().get("/admin/overview").set(await login("linh"))).status).toBe(403);
  });

  it("answers an admin with the overview, defaulting to 7 days (AC1, AC6)", async () => {
    const res = await http().get("/admin/overview").set(await login("boss"));
    expect(res.status).toBe(200);
    expect(res.body.range).toBe("7d");
    expect(res.body.learning.daily).toHaveLength(7);
    expect(res.body.content.lessons.published).toBe(1);
  });

  it("validates the query and answers 404 for an unknown learner (AC10)", async () => {
    const auth = await login("boss");
    expect((await http().get("/admin/overview?range=1y").set(auth)).status).toBe(400);
    expect((await http().get("/admin/overview?nope=1").set(auth)).status).toBe(400);
    expect((await http().get("/admin/overview?userId=ghost").set(auth)).status).toBe(404);
    expect((await http().get("/admin/overview?userId=u1&range=30d").set(auth)).status).toBe(200);
  });
});

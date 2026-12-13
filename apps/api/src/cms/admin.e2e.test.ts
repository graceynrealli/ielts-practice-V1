import "reflect-metadata";
import { join } from "node:path";
import { readdirSync, readFileSync } from "node:fs";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ALL_PERMISSIONS, difficultySplit } from "@ielts/shared";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { CMS_STORE } from "./cms-store";
import { MemoryCmsStore } from "./memory-cms-store";

const lessonsDir = join(__dirname, "../../../../content/lessons");
const LESSON_COUNT = readdirSync(lessonsDir).filter((f) => f.endsWith(".json")).length;
const LESSON = "a1-05-so-huu";
const SLUG = "so-huu";
const fileContent = JSON.parse(readFileSync(join(lessonsDir, `${LESSON}.json`), "utf8")) as Record<string, unknown>;

const profiles: Record<string, { sub: string; email: string; name: string }> = {
  boss: { sub: "g-boss", email: "Boss@Example.com", name: "Boss" },
  linh: { sub: "g-linh", email: "linh@example.com", name: "Linh" },
  minh: { sub: "g-minh", email: "minh@example.com", name: "Minh" },
};
const fakeGoogle = { verify: async (token: string) => profiles[token] ?? null };

describe("admin CMS api", () => {
  let app: INestApplication;
  let cms: MemoryCmsStore;
  let store: MemoryStore;

  beforeEach(async () => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = lessonsDir;
    process.env["ADMIN_EMAILS"] = "boss@example.com";
    store = new MemoryStore();
    cms = new MemoryCmsStore(store);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(GOOGLE_VERIFIER).useValue(fakeGoogle)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    delete process.env["ADMIN_EMAILS"];
  });

  const http = () => request(app.getHttpServer());
  const login = async (who: string): Promise<string> => {
    const res = await http().post("/auth/google").send({ idToken: who });
    return (res.body as { accessToken: string }).accessToken;
  };
  const userId = (email: string): string => {
    const user = [...store.users.values()].find((u) => u.email.toLowerCase() === email);
    if (!user) throw new Error("no such user");
    return user.id;
  };
  const roleId = async (key: string): Promise<string> => {
    const role = await cms.findRoleByKey(key);
    if (!role) throw new Error("no such role");
    return role.id;
  };
  const give = async (adminToken: string, email: string, ...keys: string[]) => {
    const roleIds = await Promise.all(keys.map(roleId));
    const res = await http().put(`/admin/users/${userId(email)}/roles`).set("Authorization", `Bearer ${adminToken}`).send({ roleIds });
    expect(res.status).toBe(200);
  };
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  it("serves every seeded lesson from the database unchanged", async () => {
    const res = await http().get(`/lessons/${SLUG}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...fileContent, tracks: ["grammar", "cefr"] });
    expect((await http().get("/roadmap?track=grammar")).body.levels.flatMap((l: { lessons: unknown[] }) => l.lessons)).toHaveLength(LESSON_COUNT);
    expect((await cms.listLessons()).length).toBe(LESSON_COUNT);
  });

  it("refuses without login (401) and without the permission (403)", async () => {
    expect((await http().get("/admin/lessons")).status).toBe(401);
    const linh = await login("linh");
    expect((await http().get("/admin/lessons").set(as(linh))).status).toBe(403);
    expect((await http().get("/admin/users").set(as(linh))).status).toBe(403);
    expect((await http().get("/admin/me").set(as(linh))).body).toEqual({ permissions: [] });
  });

  it("makes ADMIN_EMAILS an admin on login, ignoring case", async () => {
    const boss = await login("boss");
    const me = await http().get("/admin/me").set(as(boss));
    expect(me.body.permissions).toContain("user.manage");
    expect((await http().get("/admin/lessons").set(as(boss))).body).toHaveLength(LESSON_COUNT);
  });

  it("keeps editors from publishing but lets reviewers publish", async () => {
    const boss = await login("boss");
    const linh = await login("linh");
    const minh = await login("minh");
    await give(boss, "linh@example.com", "editor");
    await give(boss, "minh@example.com", "reviewer");

    const draft = await http().post(`/admin/lessons/${LESSON}/versions`).set(as(linh));
    expect(draft.status).toBe(201);
    const number = draft.body.number as number;
    const edited = { ...draft.body.content, title: "Sở hữu (đã sửa)" };
    const saved = await http().put(`/admin/lessons/${LESSON}/versions/${number}`).set(as(linh)).send({ content: edited, rowVersion: draft.body.rowVersion });
    expect(saved.status).toBe(200);

    // Learners still see the published version.
    expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe(fileContent["title"]);
    expect((await http().post(`/admin/lessons/${LESSON}/versions/${number}/submit`).set(as(linh))).body.status).toBe("in_review");
    expect((await http().post(`/admin/lessons/${LESSON}/versions/${number}/publish`).set(as(linh))).status).toBe(403);
    expect((await http().put(`/admin/lessons/${LESSON}/versions/${number}`).set(as(minh)).send({ content: edited, rowVersion: 0 })).status).toBe(403);

    const published = await http().post(`/admin/lessons/${LESSON}/versions/${number}/publish`).set(as(minh));
    expect(published.status).toBe(200);
    expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe("Sở hữu (đã sửa)");
    const versions = (await http().get(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body as { status: string }[];
    expect(versions.map((v) => v.status)).toEqual(["superseded", "published"]);
  });

  it("rolls back by publishing an old version as a new one", async () => {
    const boss = await login("boss");
    const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
    await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { ...draft.content, title: "Mới" }, rowVersion: draft.rowVersion });
    await http().post(`/admin/lessons/${LESSON}/versions/${draft.number}/publish`).set(as(boss));
    expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe("Mới");
    const back = await http().post(`/admin/lessons/${LESSON}/versions/1/publish`).set(as(boss));
    expect(back.status).toBe(200);
    expect(back.body.number).toBe(3);
    expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe(fileContent["title"]);
  });

  it("rejects invalid content with the list of problems (400)", async () => {
    const boss = await login("boss");
    const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
    const broken = {
      ...draft.content,
      exercises: [{ type: "choice", difficulty: "easy", title: "t", instruction: "i", items: [{ prompt: "p", options: ["a", "a"], answer: 0, explanation: "e" }] }],
    };
    const res = await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: broken, rowVersion: draft.rowVersion });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([{ path: "exercises.0.items.0.options", message: "Hai lựa chọn giống nhau" }]);
    const notLesson = await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { title: "x" }, rowVersion: 0 });
    expect(notLesson.status).toBe(400);
  });

  it("refuses to publish a lesson with no difficulty on any exercise, with one clear error", async () => {
    const boss = await login("boss");
    const legacy = { ...fileContent, id: "a1-97-legacy", slug: "legacy", order: 97, exercises: (fileContent["exercises"] as object[]).map(({ ...e }) => { delete (e as { difficulty?: unknown }).difficulty; return e; }) };
    await cms.insertLesson({ id: "a1-97-legacy", slug: "legacy", level: "A1", order: 97, tracks: ["grammar"] });
    const version = await cms.insertVersion({ lessonId: "a1-97-legacy", status: "draft", content: legacy, authorId: null });
    const res = await http().post(`/admin/lessons/a1-97-legacy/versions/${version.number}/publish`).set(as(boss));
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([{ path: "exercises", message: "Bài chưa có mức nào có cấp bài tập" }]);
    expect((await http().get("/lessons/legacy")).status).toBe(404);
    expect((await cms.getLesson("a1-97-legacy"))?.publishedNumber).toBeNull();
  });

  it("publishes when only some mức have exercises (empty mức are allowed)", async () => {
    const boss = await login("boss");
    const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
    const onlyEasy = (draft.content.exercises as { difficulty: string }[]).map((e) => ({ ...e, difficulty: "easy" }));
    await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { ...draft.content, exercises: onlyEasy }, rowVersion: draft.rowVersion });
    expect((await http().post(`/admin/lessons/${LESSON}/versions/${draft.number}/publish`).set(as(boss))).status).toBe(200);
  });

  it("rolls back to a version saved before difficulty existed by assigning it by rule", async () => {
    const boss = await login("boss");
    const stripped = { ...fileContent, title: "Cũ", exercises: (fileContent["exercises"] as object[]).map(({ ...e }) => { delete (e as { difficulty?: unknown }).difficulty; return e; }) };
    const old = await cms.insertVersion({ lessonId: LESSON, status: "draft", content: stripped, authorId: null });
    await cms.publishVersion(LESSON, old.number, new Date());
    const next = await cms.insertVersion({ lessonId: LESSON, status: "draft", content: fileContent, authorId: null });
    await cms.publishVersion(LESSON, next.number, new Date());
    const back = await http().post(`/admin/lessons/${LESSON}/versions/${old.number}/publish`).set(as(boss));
    expect(back.status).toBe(200);
    const served = (await http().get(`/lessons/${SLUG}`)).body as { title: string; exercises: { difficulty: string }[] };
    expect(served.title).toBe("Cũ");
    const split = difficultySplit(served.exercises.length);
    expect(served.exercises.map((e) => e.difficulty)).toEqual([
      ...Array<string>(split.easy).fill("easy"),
      ...Array<string>(split.medium).fill("medium"),
      ...Array<string>(split.hard).fill("hard"),
    ]);
  });

  it("returns 409 with the newer version when two people save the same draft", async () => {
    const boss = await login("boss");
    const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
    const first = await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { ...draft.content, title: "A" }, rowVersion: draft.rowVersion });
    expect(first.status).toBe(200);
    const stale = await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { ...draft.content, title: "B" }, rowVersion: draft.rowVersion });
    expect(stale.status).toBe(409);
    expect(stale.body.content.title).toBe("A");
    expect(stale.body.rowVersion).toBe(first.body.rowVersion);
    // A second draft cannot be started while one is open.
    expect((await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).status).toBe(409);
  });

  it("keeps the live slug reserved while a draft renames it", async () => {
    const boss = await login("boss");
    const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
    await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { ...draft.content, slug: "so-huu-moi" }, rowVersion: draft.rowVersion });
    expect((await http().get(`/lessons/${SLUG}`)).status).toBe(200);
    const taken = await http().post("/admin/lessons").set(as(boss)).send({ content: { ...fileContent, id: "a1-98-x", slug: SLUG, order: 98 } });
    expect(taken.status).toBe(400);
    expect(taken.body.errors.map((e: { path: string }) => e.path)).toContain("slug");
  });

  it("creates a new lesson, refuses a duplicate id/slug/position, and archives", async () => {
    const boss = await login("boss");
    const content = { ...fileContent, id: "a1-99-new", slug: "new", order: 99 };
    const created = await http().post("/admin/lessons").set(as(boss)).send({ content });
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("draft");
    expect((await http().get("/lessons/new")).status).toBe(404);
    const dup = await http().post("/admin/lessons").set(as(boss)).send({ content });
    expect(dup.status).toBe(400);
    expect(dup.body.errors.map((e: { path: string }) => e.path).sort()).toEqual(["id", "order", "slug"]);
    await http().post(`/admin/lessons/a1-99-new/versions/1/publish`).set(as(boss));
    expect((await http().get("/lessons/new")).status).toBe(200);
    expect((await http().post("/admin/lessons/a1-99-new/archive").set(as(boss))).status).toBe(204);
    expect((await http().get("/lessons/new")).status).toBe(404);
  });

  it("never lets the last admin lose the role, and keeps the admin role complete", async () => {
    const boss = await login("boss");
    const res = await http().put(`/admin/users/${userId("boss@example.com")}/roles`).set(as(boss)).send({ roleIds: [] });
    expect(res.status).toBe(409);
    const adminRole = await cms.findRoleByKey("admin");
    const upd = await http().put(`/admin/roles/${adminRole?.id}`).set(as(boss)).send({ name: "x", permissions: [] });
    expect(upd.status).toBe(200);
    expect(upd.body.permissions).toHaveLength(ALL_PERMISSIONS.length);
    expect(upd.body.name).toBe("Quản trị");
  });

  it("creates custom roles and writes the audit log", async () => {
    const boss = await login("boss");
    const role = await http().post("/admin/roles").set(as(boss)).send({ name: "Trưởng biên tập", permissions: ["lesson.read_draft", "lesson.publish"] });
    expect(role.status).toBe(201);
    expect((await http().post("/admin/roles").set(as(boss)).send({ name: "Trưởng biên tập", permissions: [] })).status).toBe(409);
    expect((await http().post("/admin/roles").set(as(boss)).send({ name: "x", permissions: ["nope"] })).status).toBe(400);
    const audit = (await http().get("/admin/audit").set(as(boss))).body.items as { action: string }[];
    expect(audit.map((a) => a.action)).toContain("role.create");
  });
});

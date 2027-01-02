import "reflect-metadata";
import { join } from "node:path";
import { readdirSync, readFileSync } from "node:fs";
import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { ALL_PERMISSIONS, difficultySplit, lessonSchema } from "@ielts/shared";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../app.module";
import { configureBodyParser } from "../body-parser";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { CMS_STORE } from "./cms-store";
import { MemoryCmsStore } from "./memory-cms-store";
import { PROGRAM_STORE } from "../programs/program-store";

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
      .overrideProvider(PROGRAM_STORE).useValue(cms.programs)
      .overrideProvider(GOOGLE_VERIFIER).useValue(fakeGoogle)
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
  /** Submit or publish the way the editor does: with the rowVersion it currently shows. */
  const act = async (token: string, lesson: string, number: number, name: "submit" | "publish") => {
    const current = await cms.getVersion(lesson, number);
    return http().post(`/admin/lessons/${lesson}/versions/${number}/${name}`).set(as(token)).send({ rowVersion: current?.rowVersion ?? 0 });
  };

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
    expect((await act(linh, LESSON, number, "submit")).body.status).toBe("in_review");
    expect((await act(linh, LESSON, number, "publish")).status).toBe(403);
    expect((await http().put(`/admin/lessons/${LESSON}/versions/${number}`).set(as(minh)).send({ content: edited, rowVersion: 0 })).status).toBe(403);

    const published = await act(minh, LESSON, number, "publish");
    expect(published.status).toBe(200);
    expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe("Sở hữu (đã sửa)");
    const versions = (await http().get(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body as { status: string }[];
    expect(versions.map((v) => v.status)).toEqual(["superseded", "published"]);
  });

  it("rolls back by publishing an old version as a new one", async () => {
    const boss = await login("boss");
    const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
    await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: { ...draft.content, title: "Mới" }, rowVersion: draft.rowVersion });
    await act(boss, LESSON, draft.number, "submit");
    await act(boss, LESSON, draft.number, "publish");
    expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe("Mới");
    const back = await act(boss, LESSON, 1, "publish");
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
    const version = await cms.insertVersion({ lessonId: "a1-97-legacy", status: "in_review", content: legacy, authorId: null });
    const res = await act(boss, "a1-97-legacy", version.number, "publish");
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
    await act(boss, LESSON, draft.number, "submit");
    expect((await act(boss, LESSON, draft.number, "publish")).status).toBe(200);
  });

  it("rolls back to a version saved before difficulty existed by assigning it by rule", async () => {
    const boss = await login("boss");
    const stripped = { ...fileContent, title: "Cũ", exercises: (fileContent["exercises"] as object[]).map(({ ...e }) => { delete (e as { difficulty?: unknown }).difficulty; return e; }) };
    const old = await cms.insertVersion({ lessonId: LESSON, status: "draft", content: stripped, authorId: null });
    await cms.publishVersion(LESSON, old.number, old.rowVersion, new Date());
    const next = await cms.insertVersion({ lessonId: LESSON, status: "draft", content: fileContent, authorId: null });
    await cms.publishVersion(LESSON, next.number, next.rowVersion, new Date());
    const back = await act(boss, LESSON, old.number, "publish");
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

  it("places an imported lesson only in the chosen group, filling what the file leaves out", async () => {
    const boss = await login("boss");
    const rest = Object.fromEntries(Object.entries(fileContent).filter(([key]) => !["level", "order", "tracks"].includes(key)));
    const content = { ...rest, id: "ielts-reading-1", slug: "ielts-reading-1" };
    const placement = { programId: "ielts", groupId: "ielts-reading", levelCode: "B1" };
    const preview = await http().post("/admin/lessons/import/preview").set(as(boss)).send({ content, placement });
    expect(preview.body).toMatchObject({ status: "new", errors: [] });

    const res = await http().post("/admin/lessons/import").set(as(boss)).send({ content, expectedLatest: null, placement });
    expect(res.status).toBe(201);
    expect(res.body.content).toMatchObject({ level: "B1", tracks: ["ielts"] });
    expect(await cms.programs.listUnits({ unit: { type: "lesson", id: "ielts-reading-1" } })).toMatchObject([placement]);
  });

  it("refuses a placement that does not exist and creates nothing", async () => {
    const boss = await login("boss");
    const content = { ...fileContent, id: "a1-98-x", slug: "x98", order: 98 };
    const res = await http().post("/admin/lessons").set(as(boss)).send({ content, placement: { programId: "ielts", groupId: "cefr-a1", levelCode: null } });
    expect(res.status).toBe(400);
    expect(await cms.getLesson("a1-98-x")).toBeNull();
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
    await act(boss, "a1-99-new", 1, "submit");
    await act(boss, "a1-99-new", 1, "publish");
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

  describe("finding users (FEAT-038 R13)", () => {
    const find = async (token: string, query: string) => http().get(`/admin/users${query}`).set(as(token));
    const emails = (body: { items: { email: string }[] }) => body.items.map((u) => u.email.toLowerCase());

    it("searches name and email ignoring case, filters by role and pages by 25", async () => {
      const boss = await login("boss");
      await login("linh");
      await login("minh");
      await give(boss, "linh@example.com", "editor");

      const all = await find(boss, "");
      expect(all.body).toMatchObject({ total: 3, page: 1, pageSize: 25 });
      expect(emails((await find(boss, "?q=LIN")).body)).toEqual(["linh@example.com"]);
      expect(emails((await find(boss, `?roleId=${await roleId("editor")}`)).body)).toEqual(["linh@example.com"]);
      expect((await find(boss, `?q=minh&roleId=${await roleId("editor")}`)).body).toMatchObject({ items: [], total: 0 });
      expect((await find(boss, "?page=2")).body).toMatchObject({ items: [], total: 3, page: 2 });
    });

    it("refuses a page or a search it cannot use (400)", async () => {
      const boss = await login("boss");
      expect((await find(boss, "?page=0")).status).toBe(400);
      expect((await find(boss, "?page=abc")).status).toBe(400);
      expect((await find(boss, "?page=1e308")).status).toBe(400);
      expect((await find(boss, `?q=${"x".repeat(81)}`)).status).toBe(400);
    });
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

  describe("publishing exactly what was reviewed (FEAT-023)", () => {
    const action = (token: string, number: number, name: "submit" | "publish", body: object) =>
      http().post(`/admin/lessons/${LESSON}/versions/${number}/${name}`).set(as(token)).send(body);
    const save = (token: string, number: number, content: object, rowVersion: number) =>
      http().put(`/admin/lessons/${LESSON}/versions/${number}`).set(as(token)).send({ content, rowVersion });
    const liveTitle = async () => (await http().get(`/lessons/${SLUG}`)).body.title as string;
    const openDraft = async () => {
      const boss = await login("boss");
      const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss))).body;
      return { boss, draft };
    };

    it("refuses to publish content saved after the reviewer opened it (409)", async () => {
      const { boss, draft } = await openDraft();
      const reviewed = (await action(boss, draft.number, "submit", { rowVersion: draft.rowVersion })).body;
      const later = await save(boss, draft.number, { ...draft.content, title: "Chưa duyệt" }, reviewed.rowVersion);
      expect(later.status).toBe(200);
      const res = await action(boss, draft.number, "publish", { rowVersion: reviewed.rowVersion });
      expect(res.status).toBe(409);
      expect(res.body.content.title).toBe("Chưa duyệt");
      expect(res.body.rowVersion).toBe(later.body.rowVersion);
      expect(await liveTitle()).toBe(fileContent["title"]);
    });

    it("refuses to submit with a stale rowVersion (409)", async () => {
      const { boss, draft } = await openDraft();
      const saved = (await save(boss, draft.number, { ...draft.content, title: "Sau" }, draft.rowVersion)).body;
      const res = await action(boss, draft.number, "submit", { rowVersion: draft.rowVersion });
      expect(res.status).toBe(409);
      expect(res.body.rowVersion).toBe(saved.rowVersion);
    });

    it("needs a rowVersion to submit or publish (400)", async () => {
      const { boss, draft } = await openDraft();
      expect((await action(boss, draft.number, "submit", {})).status).toBe(400);
      expect((await action(boss, draft.number, "publish", {})).status).toBe(400);
    });

    it("never changes a published version through save or the store", async () => {
      const { boss, draft } = await openDraft();
      const reviewed = (await action(boss, draft.number, "submit", { rowVersion: draft.rowVersion })).body;
      const published = (await action(boss, draft.number, "publish", { rowVersion: reviewed.rowVersion })).body;
      expect((await save(boss, draft.number, { ...draft.content, title: "Lén" }, published.rowVersion)).status).toBe(409);
      // The store refuses too: a save that passed the status check just before the publish must not land.
      expect(await cms.updateVersion(LESSON, draft.number, published.rowVersion, { content: draft.content, status: "draft" }, null)).toBeNull();
      expect(await cms.publishVersion(LESSON, draft.number, published.rowVersion, new Date())).toBeNull();
      expect((await cms.getVersion(LESSON, draft.number))?.status).toBe("published");
    });

    it("leaves the live version alone when the claimed rowVersion is stale", async () => {
      const { boss, draft } = await openDraft();
      await action(boss, draft.number, "submit", { rowVersion: draft.rowVersion });
      expect(await cms.publishVersion(LESSON, draft.number, draft.rowVersion, new Date())).toBeNull();
      expect((await cms.getVersion(LESSON, 1))?.status).toBe("published");
      expect((await cms.getLesson(LESSON))?.publishedNumber).toBe(1);
    });
  });

  describe("reading the audit log (FEAT-038 R13)", () => {
    const read = (token: string, query: string) => http().get(`/admin/audit${query}`).set(as(token));
    const seed = async () => {
      const boss = await login("boss");
      const actorId = userId("boss@example.com");
      cms.audit.length = 0;
      const add = (action: string, entity: string, entityId: string, createdAt: string) =>
        cms.audit.push({ id: entityId + createdAt, actorId, action, entity, entityId, detail: null, createdAt: new Date(createdAt) });
      add("lesson.publish", "lesson", "a1-04", "2026-03-10T18:00:00Z"); // 11 March in Vietnam
      add("vocab.update", "vocab", "apple", "2026-03-10T10:00:00Z");
      add("lesson.save", "lesson", "a1-03", "2026-03-09T10:00:00Z");
      return boss;
    };
    const ids = (body: { items: { entityId: string }[] }) => body.items.map((a) => a.entityId);

    it("names who did it, newest first, 25 a page", async () => {
      const boss = await seed();
      const res = await read(boss, "");
      expect(res.body).toMatchObject({ total: 3, page: 1, pageSize: 25 });
      expect(ids(res.body)).toEqual(["a1-04", "apple", "a1-03"]);
      expect(res.body.items[0].actorName).toBe(store.users.get(userId("boss@example.com"))?.name);
      expect((await read(boss, "?page=2")).body).toMatchObject({ items: [], total: 3 });
    });

    it("filters by kind of action, object and Vietnamese calendar days", async () => {
      const boss = await seed();
      expect(ids((await read(boss, "?action=lesson.")).body)).toEqual(["a1-04", "a1-03"]);
      expect(ids((await read(boss, "?q=APP")).body)).toEqual(["apple"]);
      expect(ids((await read(boss, "?from=2026-03-11")).body)).toEqual(["a1-04"]);
      expect(ids((await read(boss, "?from=2026-03-10&to=2026-03-10")).body)).toEqual(["apple"]);
    });

    it("refuses filters it cannot read (400)", async () => {
      const boss = await login("boss");
      for (const query of ["?page=0", "?from=hom-qua", "?to=2026-02-30", `?q=${"x".repeat(81)}`]) {
        expect((await read(boss, query)).status).toBe(400);
      }
    });
  });

  describe("review before publishing (FEAT-023)", () => {
    const newDraft = async (token: string) => (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(token))).body;

    it("refuses to publish a draft that was never submitted, even for an admin (409)", async () => {
      const boss = await login("boss");
      const draft = await newDraft(boss);
      const res = await act(boss, LESSON, draft.number, "publish");
      expect(res.status).toBe(409);
      expect(res.body.message).toBe("Cần gửi duyệt trước khi xuất bản");
      expect((await cms.getLesson(LESSON))?.publishedNumber).toBe(1);
    });

    it("sends an edited in-review version back to draft, so it must be submitted again", async () => {
      const boss = await login("boss");
      const draft = await newDraft(boss);
      const reviewed = (await act(boss, LESSON, draft.number, "submit")).body;
      const saved = await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(boss)).send({ content: draft.content, rowVersion: reviewed.rowVersion });
      expect(saved.body.status).toBe("draft");
      expect((await act(boss, LESSON, draft.number, "publish")).status).toBe(409);
      await act(boss, LESSON, draft.number, "submit");
      expect((await act(boss, LESSON, draft.number, "publish")).status).toBe(200);
    });
  });

  describe("no self review (FEAT-023 R4)", () => {
    const newDraft = async (token: string) => (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(token))).body;
    const save = (token: string, number: number, content: object, rowVersion: number) =>
      http().put(`/admin/lessons/${LESSON}/versions/${number}`).set(as(token)).send({ content, rowVersion });
    const setup = async () => {
      const boss = await login("boss");
      const linh = await login("linh");
      const minh = await login("minh");
      await give(boss, "linh@example.com", "editor", "reviewer");
      await give(boss, "minh@example.com", "editor", "reviewer");
      return { boss, linh, minh };
    };
    const SELF = "Bạn đã viết bản này, cần người khác duyệt";

    it("AC5 refuses the writer (403) and lets another publisher do it", async () => {
      const { linh, minh } = await setup();
      const draft = await newDraft(linh);
      await save(linh, draft.number, { ...draft.content, title: "Của Linh" }, draft.rowVersion);
      await act(linh, LESSON, draft.number, "submit");
      const own = await act(linh, LESSON, draft.number, "publish");
      expect(own.status).toBe(403);
      expect(own.body.message).toBe(SELF);
      expect((await cms.getLesson(LESSON))?.publishedNumber).toBe(1);
      expect((await act(minh, LESSON, draft.number, "publish")).status).toBe(200);
    });

    it("keeps every writer recorded once, even after another person saves and submits", async () => {
      const { linh, minh } = await setup();
      const draft = await newDraft(linh);
      const first = (await save(linh, draft.number, draft.content, draft.rowVersion)).body;
      const second = (await save(linh, draft.number, draft.content, first.rowVersion)).body;
      await save(minh, draft.number, draft.content, second.rowVersion);
      await act(minh, LESSON, draft.number, "submit");
      expect((await cms.getVersion(LESSON, draft.number))?.editorIds).toEqual([userId("linh@example.com"), userId("minh@example.com")]);
      expect((await act(linh, LESSON, draft.number, "publish")).status).toBe(403);
      expect((await act(minh, LESSON, draft.number, "publish")).status).toBe(403);
    });

    it("does not count opening a draft or submitting it as writing", async () => {
      const { linh, minh } = await setup();
      const draft = await newDraft(linh);
      await save(minh, draft.number, draft.content, draft.rowVersion);
      await act(linh, LESSON, draft.number, "submit");
      expect((await act(linh, LESSON, draft.number, "publish")).status).toBe(200);
    });

    it("counts creating a lesson and importing one as writing", async () => {
      const { linh } = await setup();
      const created = { ...fileContent, id: "a1-99-new", slug: "new", order: 99 };
      await http().post("/admin/lessons").set(as(linh)).send({ content: created });
      await act(linh, "a1-99-new", 1, "submit");
      expect((await act(linh, "a1-99-new", 1, "publish")).status).toBe(403);
      const imported = { ...fileContent, id: "a1-98-imp", slug: "imp", order: 98 };
      expect((await http().post("/admin/lessons/import").set(as(linh)).send({ content: imported, expectedLatest: null })).status).toBe(201);
      await act(linh, "a1-98-imp", 1, "submit");
      expect((await act(linh, "a1-98-imp", 1, "publish")).status).toBe(403);
    });

    it("AC6 lets an admin publish what they wrote", async () => {
      const boss = await login("boss");
      const draft = await newDraft(boss);
      await save(boss, draft.number, draft.content, draft.rowVersion);
      await act(boss, LESSON, draft.number, "submit");
      expect((await act(boss, LESSON, draft.number, "publish")).status).toBe(200);
    });

    it("R5 lets a writer roll back to a version that was live before", async () => {
      const { boss, linh, minh } = await setup();
      const draft = await newDraft(linh);
      await save(linh, draft.number, draft.content, draft.rowVersion);
      await act(linh, LESSON, draft.number, "submit");
      await act(minh, LESSON, draft.number, "publish");
      const next = await newDraft(boss);
      await act(boss, LESSON, next.number, "submit");
      await act(boss, LESSON, next.number, "publish");
      expect((await act(linh, LESSON, draft.number, "publish")).status).toBe(200);
    });
  });

  describe("no privilege escalation through roles", () => {
    const REFUSED = "Bạn không thể cấp hoặc sửa quyền mà mình không có";
    const ADMIN_ONLY = "Chỉ Quản trị mới được giao vai trò Quản trị";
    /** Linh manages users and roles and may read drafts, nothing else. */
    const setup = async () => {
      const boss = await login("boss");
      const linh = await login("linh");
      await login("minh");
      const manager = (await http().post("/admin/roles").set(as(boss)).send({ name: "Quản lý", permissions: ["user.manage", "role.manage", "lesson.read_draft"] })).body;
      await http().put(`/admin/users/${userId("linh@example.com")}/roles`).set(as(boss)).send({ roleIds: [manager.id] });
      return { boss, linh, manager: manager.id as string };
    };
    const setRoles = (token: string, email: string, roleIds: string[]) =>
      http().put(`/admin/users/${userId(email)}/roles`).set(as(token)).send({ roleIds });
    const rolesOf = async (email: string) => (await cms.listUsers()).find((u) => u.id === userId(email))?.roleIds;

    it("does not let a non-admin assign the admin role, to themselves or others (403)", async () => {
      const { linh, manager } = await setup();
      const admin = await roleId("admin");
      for (const email of ["linh@example.com", "minh@example.com"]) {
        const res = await setRoles(linh, email, [manager, admin]);
        expect(res.status).toBe(403);
        expect(res.body.message).toBe(ADMIN_ONLY);
      }
      expect(await rolesOf("linh@example.com")).toEqual([manager]);
    });

    it("does not let them assign a role with a permission they lack (403)", async () => {
      const { linh } = await setup();
      const res = await setRoles(linh, "minh@example.com", [await roleId("editor")]);
      expect(res.status).toBe(403);
      expect(res.body.message).toBe(REFUSED);
      expect(await rolesOf("minh@example.com")).toEqual([]);
    });

    it("lets them assign what they hold and leave a user's other roles in place", async () => {
      const { boss, linh, manager } = await setup();
      const editor = await roleId("editor");
      await setRoles(boss, "minh@example.com", [editor]);
      expect((await setRoles(linh, "minh@example.com", [editor, manager])).status).toBe(200);
    });

    it("does not let them remove the admin role or a role stronger than theirs (403)", async () => {
      const { boss, linh } = await setup();
      const admin = await roleId("admin");
      const editor = await roleId("editor");
      await setRoles(boss, "minh@example.com", [admin]);
      expect((await setRoles(linh, "minh@example.com", [])).body.message).toBe(ADMIN_ONLY);
      await setRoles(boss, "minh@example.com", [editor]);
      expect((await setRoles(linh, "minh@example.com", [])).body.message).toBe(REFUSED);
      expect(await rolesOf("minh@example.com")).toEqual([editor]);
    });

    it("does not let them create a role with a permission they lack (403)", async () => {
      const { linh } = await setup();
      const res = await http().post("/admin/roles").set(as(linh)).send({ name: "Lén", permissions: ["lesson.publish"] });
      expect(res.status).toBe(403);
      expect(res.body.message).toBe(REFUSED);
      expect((await cms.listRoles()).map((r) => r.name)).not.toContain("Lén");
      expect((await http().post("/admin/roles").set(as(linh)).send({ name: "Xem", permissions: ["lesson.read_draft"] })).status).toBe(201);
    });

    it("does not let them add such a permission to a role, or edit a role that has one (403)", async () => {
      const { linh, manager } = await setup();
      const widen = await http().put(`/admin/roles/${manager}`).set(as(linh)).send({ name: "Quản lý", permissions: ["user.manage", "role.manage", "xp.manage"] });
      expect(widen.status).toBe(403);
      const editor = await roleId("editor");
      const strip = await http().put(`/admin/roles/${editor}`).set(as(linh)).send({ name: "Biên tập", permissions: [] });
      expect(strip.status).toBe(403);
      expect((await cms.getRole(editor))?.permissions).toContain("lesson.edit");
      const admin = await http().put(`/admin/roles/${await roleId("admin")}`).set(as(linh)).send({ name: "x", permissions: [] });
      expect(admin.status).toBe(403);
    });

    it("lets an admin do all of it", async () => {
      const { boss } = await setup();
      expect((await setRoles(boss, "minh@example.com", [await roleId("admin")])).status).toBe(200);
      expect((await http().post("/admin/roles").set(as(boss)).send({ name: "Đủ", permissions: [...ALL_PERMISSIONS] })).status).toBe(201);
    });
  });

  describe("export (FEAT-028)", () => {
    const exportLessons = (token: string, ids: string, source: string) =>
      http().get("/admin/lessons/export").query({ ids, source }).set(as(token));
    const exportAudit = () => cms.audit.filter((a) => a.action === "lesson.export").map((a) => a.entityId).sort();
    const OTHER = "a1-04-danh-tu-dem-duoc";
    const draftWithTitle = async (token: string, title: string) => {
      const draft = (await http().post(`/admin/lessons/${LESSON}/versions`).set(as(token))).body;
      await http().put(`/admin/lessons/${LESSON}/versions/${draft.number}`).set(as(token))
        .send({ content: { ...draft.content, title }, rowVersion: draft.rowVersion });
    };

    it("needs a login and lesson.read_draft", async () => {
      expect((await http().get("/admin/lessons/export").query({ ids: LESSON, source: "latest" })).status).toBe(401);
      const linh = await login("linh");
      expect((await exportLessons(linh, LESSON, "latest")).status).toBe(403);
      expect(exportAudit()).toEqual([]);
    });

    it("rejects a missing or unknown source and empty or too many ids (400)", async () => {
      const boss = await login("boss");
      expect((await http().get("/admin/lessons/export").query({ ids: LESSON }).set(as(boss))).status).toBe(400);
      expect((await exportLessons(boss, LESSON, "draft")).status).toBe(400);
      expect((await exportLessons(boss, ",", "latest")).status).toBe(400);
      const many = Array.from({ length: 201 }, (_, i) => `x-${i}`).join(",");
      expect((await exportLessons(boss, many, "latest")).status).toBe(400);
    });

    it("returns lessons that pass the schema and writes one audit row each", async () => {
      const boss = await login("boss");
      const res = await exportLessons(boss, `${LESSON},${OTHER},${LESSON}`, "published");
      expect(res.status).toBe(200);
      expect(res.body.skipped).toEqual([]);
      expect(res.body.lessons.map((l: { id: string }) => l.id)).toEqual([LESSON, OTHER]);
      for (const lesson of res.body.lessons) expect(lessonSchema.safeParse(lesson).success).toBe(true);
      expect(exportAudit()).toEqual([OTHER, LESSON]);
    });

    it("gives the live version for published and the newest draft for latest", async () => {
      const boss = await login("boss");
      await draftWithTitle(boss, "Bản nháp mới");
      expect((await exportLessons(boss, LESSON, "published")).body.lessons[0].title).toBe(fileContent["title"]);
      expect((await exportLessons(boss, LESSON, "latest")).body.lessons[0].title).toBe("Bản nháp mới");
    });

    it("writes where the lesson sits now, not where it was created", async () => {
      const boss = await login("boss");
      const group = (await cms.programs.listGroups("grammar")).find((g) => g.code === "b1")!;
      await cms.programs.replacePlacements({ type: "lesson", id: LESSON }, [{ programId: "grammar", groupId: group.id, levelCode: "B1", position: 7 }]);
      expect((await exportLessons(boss, LESSON, "published")).body.lessons[0]).toMatchObject({ level: "B1", order: 7, tracks: ["grammar"] });
    });

    it("skips never published and unknown lessons, and says why", async () => {
      const boss = await login("boss");
      const fresh = { ...fileContent, id: "a1-90-moi", slug: "moi", order: 90 };
      expect((await http().post("/admin/lessons").set(as(boss)).send({ content: fresh })).status).toBe(201);
      const res = await exportLessons(boss, `a1-90-moi,khong-co,${LESSON}`, "published");
      expect(res.body.skipped).toEqual([{ id: "a1-90-moi", reason: "never_published" }, { id: "khong-co", reason: "not_found" }]);
      expect(res.body.lessons).toHaveLength(1);
      expect(exportAudit()).toEqual([LESSON]);
      expect((await exportLessons(boss, "a1-90-moi", "latest")).body.lessons[0].id).toBe("a1-90-moi");
    });

    it("exports an archived lesson", async () => {
      const boss = await login("boss");
      await http().post(`/admin/lessons/${LESSON}/archive`).set(as(boss));
      expect((await exportLessons(boss, LESSON, "published")).body.lessons).toHaveLength(1);
    });

    it("fills difficulty by rule and still exports a draft that no longer passes the schema", async () => {
      const boss = await login("boss");
      const exercises = (fileContent["exercises"] as Record<string, unknown>[]).map((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== "difficulty")));
      await cms.insertVersion({ lessonId: LESSON, status: "draft", content: { ...fileContent, exercises }, authorId: null });
      await cms.insertVersion({ lessonId: OTHER, status: "draft", content: { id: OTHER }, authorId: null });
      const res = await exportLessons(boss, `${LESSON},${OTHER}`, "latest");
      expect(res.status).toBe(200);
      expect(res.body.lessons[0].exercises.every((e: object) => "difficulty" in e)).toBe(true);
      expect(res.body.lessons[1]).toEqual({ id: OTHER });
    });
  });

  describe("import (FEAT-028)", () => {
    const preview = (token: string, content: unknown) => http().post("/admin/lessons/import/preview").set(as(token)).send({ content });
    const importLesson = (token: string, content: unknown, expectedLatest: number | null) =>
      http().post("/admin/lessons/import").set(as(token)).send({ content, expectedLatest });
    const fresh = { ...fileContent, id: "a1-90-moi", slug: "moi", order: 90, tracks: ["grammar"] };
    const stored = async (token: string) =>
      (await http().get("/admin/lessons/export").query({ ids: LESSON, source: "latest" }).set(as(token))).body.lessons[0] as Record<string, unknown>;
    const snapshot = async () => ({ lessons: (await cms.listLessons()).length, versions: (await cms.listVersions(LESSON)).length, audit: cms.audit.length });

    it("needs a login and lesson.edit", async () => {
      expect((await http().post("/admin/lessons/import/preview").send({ content: fresh })).status).toBe(401);
      expect((await http().post("/admin/lessons/import").send({ content: fresh, expectedLatest: null })).status).toBe(401);
      const boss = await login("boss");
      const minh = await login("minh");
      await give(boss, "minh@example.com", "reviewer");
      expect((await preview(minh, fresh)).status).toBe(403);
      expect((await importLesson(minh, fresh, null)).status).toBe(403);
    });

    it("rejects a body of the wrong shape (400)", async () => {
      const boss = await login("boss");
      expect((await http().post("/admin/lessons/import/preview").set(as(boss)).send({})).status).toBe(400);
      expect((await http().post("/admin/lessons/import").set(as(boss)).send({ content: fresh })).status).toBe(400);
    });

    it("takes a lesson up to 2 MB, and only on admin routes", async () => {
      const boss = await login("boss");
      const sized = (kb: number) => ({ ...fresh, sections: [{ type: "text", title: "Lý thuyết", body: "a".repeat(kb * 1024) }] });
      const big = await importLesson(boss, sized(900), null);
      expect(big.status).toBe(201);
      expect((await preview(boss, sized(2100))).status).toBe(413);
      expect((await http().post("/auth/google").send({ idToken: "a".repeat(600 * 1024) })).status).toBe(413);
    });

    it("previews every kind of lesson without writing anything", async () => {
      const boss = await login("boss");
      const same = await stored(boss);
      const before = await snapshot();
      expect((await preview(boss, same)).body).toEqual({ status: "identical", lessonId: LESSON, latestNumber: 1, errors: [], warnings: [], changes: [] });
      const changed = (await preview(boss, { ...same, title: "Mới" })).body;
      expect(changed).toMatchObject({ status: "changed", latestNumber: 1, changes: [{ path: "title", kind: "changed", before: fileContent["title"], after: "Mới" }] });
      expect((await preview(boss, fresh)).body).toMatchObject({ status: "new", latestNumber: null, errors: [], changes: [] });
      const bad = (await preview(boss, { ...fresh, slug: SLUG })).body;
      expect(bad.status).toBe("invalid");
      expect(bad.errors).toContainEqual({ path: "slug", message: `Slug "${SLUG}" đã có` });
      expect((await preview(boss, null)).body).toMatchObject({ status: "invalid", lessonId: null });
      expect(await snapshot()).toEqual(before);
    });

    it("warns about unknown fields and does not store them", async () => {
      const boss = await login("boss");
      const res = await preview(boss, { ...fresh, hnit: "x" });
      expect(res.body).toMatchObject({ status: "new", warnings: [{ path: "hnit" }] });
      const created = await importLesson(boss, { ...fresh, hnit: "x" }, null);
      expect(created.status).toBe(201);
      expect(created.body.content).not.toHaveProperty("hnit");
    });

    it("creates a new lesson as a draft by the importer, hidden from learners, with one audit row", async () => {
      const boss = await login("boss");
      const res = await importLesson(boss, fresh, null);
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ lessonId: "a1-90-moi", number: 1, status: "draft", authorId: userId("boss@example.com") });
      expect((await http().get("/lessons/moi")).status).toBe(404);
      expect(cms.audit.filter((a) => a.action === "lesson.import").map((a) => a.entityId)).toEqual(["a1-90-moi"]);
      expect((await act(boss, "a1-90-moi", 1, "submit")).status).toBe(200);
      expect((await act(boss, "a1-90-moi", 1, "publish")).status).toBe(200);
      expect((await http().get("/lessons/moi")).status).toBe(200);
    });

    it("adds a draft to a changed lesson even when the content version is the same", async () => {
      const boss = await login("boss");
      const edited = { ...(await stored(boss)), title: "Sửa trong file" };
      const res = await importLesson(boss, edited, 1);
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ number: 2, status: "draft" });
      expect((await http().get(`/lessons/${SLUG}`)).body.title).toBe(fileContent["title"]);
      expect((await cms.listVersions(LESSON))).toHaveLength(2);
    });

    it("refuses with 409 what preview would skip, and a lesson that changed since preview", async () => {
      const boss = await login("boss");
      const same = await stored(boss);
      expect((await importLesson(boss, same, 1)).status).toBe(409);
      const stale = await importLesson(boss, { ...same, title: "A" }, 5);
      expect(stale.status).toBe(409);
      expect(stale.body.message).toContain("đã đổi");
      await http().post(`/admin/lessons/${LESSON}/versions`).set(as(boss));
      expect((await preview(boss, { ...same, title: "A" })).body.status).toBe("open_draft");
      const busy = await importLesson(boss, { ...same, title: "A" }, 1);
      expect(busy.status).toBe(409);
      expect(busy.body.message).toContain("bản nháp");
      expect(await cms.listVersions(LESSON)).toHaveLength(2);
    });

    it("skips an archived lesson", async () => {
      const boss = await login("boss");
      const same = await stored(boss);
      await http().post(`/admin/lessons/${LESSON}/archive`).set(as(boss));
      expect((await preview(boss, { ...same, title: "A" })).body.status).toBe("archived");
      expect((await importLesson(boss, { ...same, title: "A" }, 1)).status).toBe(409);
    });

    it("answers 400 with the problems for an invalid lesson", async () => {
      const boss = await login("boss");
      const res = await importLesson(boss, { ...fresh, title: "" }, null);
      expect(res.status).toBe(400);
      expect(res.body.errors.length).toBeGreaterThan(0);
      expect(await cms.getLesson("a1-90-moi")).toBeNull();
    });

    it("treats a stored version from before difficulty existed as identical to its export", async () => {
      const boss = await login("boss");
      const exercises = (fileContent["exercises"] as object[]).map((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== "difficulty")));
      await cms.insertVersion({ lessonId: LESSON, status: "draft", content: { ...fileContent, exercises }, authorId: null });
      const draft = await cms.getVersion(LESSON, 2);
      await cms.publishVersion(LESSON, 2, draft?.rowVersion ?? 0, new Date());
      expect((await preview(boss, await stored(boss))).body.status).toBe("identical");
    });

    it("never looks up an id that cannot be a lesson id", async () => {
      const boss = await login("boss");
      const lookup = vi.spyOn(cms, "getLesson");
      const res = await preview(boss, { ...fresh, id: "a\u0000b" });
      expect(res.body).toMatchObject({ status: "invalid", latestNumber: null });
      expect(lookup).not.toHaveBeenCalled();
    });

    it("can import again a lesson left without any version", async () => {
      const boss = await login("boss");
      await cms.insertLesson({ id: "a1-90-moi", slug: "moi", level: "A1", order: 90, tracks: ["grammar"] });
      expect((await preview(boss, fresh)).body).toMatchObject({ status: "new", latestNumber: null });
      expect((await importLesson(boss, fresh, null)).status).toBe(201);
    });
  });
});

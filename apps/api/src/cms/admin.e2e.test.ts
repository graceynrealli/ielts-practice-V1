import "reflect-metadata";
import { join } from "node:path";
import { readdirSync, readFileSync } from "node:fs";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ALL_PERMISSIONS, difficultySplit, lessonSchema } from "@ielts/shared";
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
});

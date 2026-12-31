import "reflect-metadata";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { LevelScale, Permission, Program, ProgramDetail, Unit, UnitPlacement } from "@ielts/shared";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { COURSE_STORE } from "../course/course-store";
import { MemoryCourseStore } from "../course/memory-course-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { PROGRAM_STORE } from "./program-store";

const fakeGoogle = { verify: async (token: string) => ({ sub: `g-${token}`, email: `${token}@example.com`, name: token }) };
const LESSON = "a1-01-dong-tu-to-be";

describe("programs api", () => {
  let app: INestApplication;
  let store: MemoryStore;
  let cms: MemoryCmsStore;
  let courses: MemoryCourseStore;

  beforeEach(async () => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = join(__dirname, "../../../../content/lessons");
    store = new MemoryStore();
    cms = new MemoryCmsStore(store);
    courses = new MemoryCourseStore();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(PROGRAM_STORE).useValue(cms.programs)
      .overrideProvider(COURSE_STORE).useValue(courses)
      .overrideProvider(GOOGLE_VERIFIER).useValue(fakeGoogle)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const signIn = async (who: string, ...permissions: Permission[]): Promise<string> => {
    const res = await http().post("/auth/google").send({ idToken: who });
    if (permissions.length) {
      const user = [...store.users.values()].find((u) => u.email === `${who}@example.com`);
      const role = await cms.createRole({ name: `role-${who}`, permissions });
      await cms.setUserRoles(user?.id ?? "", [role.id]);
    }
    return (res.body as { accessToken: string }).accessToken;
  };
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const get = (path: string, token: string) => http().get(path).set(auth(token));
  const post = (path: string, token: string, body: object) => http().post(path).set(auth(token)).send(body);
  const put = (path: string, token: string, body: object) => http().put(path).set(auth(token)).send(body);
  const del = (path: string, token: string) => http().delete(path).set(auth(token));
  const manager = () => signIn("boss", "program.manage", "lesson.read_draft", "lesson.edit", "lesson.publish", "vocab.read", "vocab.edit", "vocab.publish");

  const toeic = { id: "toeic", name: "TOEIC", status: "draft" };
  const detail = async (token: string, id: string) => (await get(`/admin/programs/${id}`, token)).body as ProgramDetail;
  const roadmapIds = async (track: string) =>
    ((await http().get(`/roadmap?track=${track}`)).body as { levels: { lessons: { id: string }[] }[] }).levels.flatMap((l) => l.lessons.map((x) => x.id));

  it("AC8 lists the three system programs and creates a new one", async () => {
    const token = await manager();
    const created = await post("/admin/programs", token, toeic);
    expect(created.status).toBe(201);
    const list = (await get("/admin/programs", token)).body as Program[];
    expect(list.map((p) => [p.id, p.system])).toEqual([["grammar", true], ["cefr", true], ["ielts", true], ["toeic", false]]);
    expect(list[0]?.unitCount).toBeGreaterThan(0);

    const again = await post("/admin/programs", token, toeic);
    expect(again.status).toBe(400);
    expect(again.body).toMatchObject({ errors: [{ path: "id" }] });
    expect((await post("/admin/programs", token, { ...toeic, id: "x", levelScaleId: "none" })).body).toMatchObject({ errors: [{ path: "levelScaleId" }] });
  });

  it("needs program.manage to change programs", async () => {
    const token = await signIn("writer", "lesson.read_draft", "lesson.edit");
    expect((await get("/admin/programs", token)).status).toBe(200);
    expect((await post("/admin/programs", token, toeic)).status).toBe(403);
    expect((await get("/admin/programs", await signIn("learner"))).status).toBe(403);
  });

  it("AC8 does not delete a system program or one with content, and does delete an empty one", async () => {
    const token = await manager();
    expect((await del("/admin/programs/grammar", token)).status).toBe(409);
    await post("/admin/programs", token, toeic);
    expect((await del("/admin/programs/toeic", token)).status).toBe(204);
    expect((await get("/admin/programs/toeic", token)).status).toBe(404);
  });

  it("AC9 adds, orders and removes groups, and refuses to remove one in use", async () => {
    const token = await manager();
    await post("/admin/programs", token, toeic);
    const saved = await put("/admin/programs/toeic/groups", token, { rowVersion: 1, groups: [{ code: "part-1", name: "Part 1" }, { code: "part-2", name: "Part 2" }] });
    expect(saved.status).toBe(200);
    const [one, two] = (saved.body as ProgramDetail).groups;
    const swapped = await put("/admin/programs/toeic/groups", token, { rowVersion: 2, groups: [two, one].map(({ id, code, name } = {} as never) => ({ id, code, name })) });
    expect((swapped.body as ProgramDetail).groups.map((g) => g.code)).toEqual(["part-2", "part-1"]);
    expect((await put("/admin/programs/toeic/groups", token, { rowVersion: 1, groups: [] })).status).toBe(409);
    expect((await put("/admin/programs/toeic/groups", token, { rowVersion: 3, groups: [{ code: "a", name: "A" }, { code: "a", name: "B" }] })).status).toBe(400);
    // The code of a group does not change (R6).
    expect((await put("/admin/programs/toeic/groups", token, { rowVersion: 3, groups: [{ id: one!.id, code: "other", name: "Part 1" }] })).status).toBe(400);

    const grammar = await detail(token, "grammar");
    const inUse = await put("/admin/programs/grammar/groups", token, { rowVersion: grammar.rowVersion, groups: [] });
    expect(inUse.status).toBe(409);
    expect((inUse.body as { unitCount: number }).unitCount).toBeGreaterThan(0);
  });

  it("AC14 puts a lesson in another program without changing what learners see there", async () => {
    const token = await manager();
    await post("/admin/programs", token, { ...toeic, levelScaleId: "cefr" });
    const group = ((await put("/admin/programs/toeic/groups", token, { rowVersion: 1, groups: [{ code: "part-1", name: "Part 1" }] })).body as ProgramDetail).groups[0]!;
    const now = (await get(`/admin/units/lesson/${LESSON}/placements`, token)).body as UnitPlacement[];
    expect(now.map((p) => p.programId).sort()).toEqual(["cefr", "grammar"]);

    const before = await roadmapIds("grammar");
    const kept = now.map(({ programId, groupId, levelCode }) => ({ programId, groupId, levelCode }));
    const added = await put(`/admin/units/lesson/${LESSON}/placements`, token, { placements: [...kept, { programId: "toeic", groupId: group.id, levelCode: "B1" }] });
    expect(added.status).toBe(200);
    expect(await roadmapIds("grammar")).toEqual(before);
    const units = (await get("/admin/programs/toeic/units", token)).body as Unit[];
    expect(units).toMatchObject([{ type: "lesson", id: LESSON, groupId: group.id, levelCode: "B1", position: 1, status: "published" }]);

    // Taking it out of grammar removes it from that tab at once.
    await put(`/admin/units/lesson/${LESSON}/placements`, token, { placements: kept.filter((p) => p.programId === "cefr") });
    expect(await roadmapIds("grammar")).not.toContain(LESSON);
    expect(await roadmapIds("cefr")).toContain(LESSON);
  });

  it("R2 refuses a level outside the scale, a foreign group and a program twice", async () => {
    const token = await manager();
    const path = `/admin/units/lesson/${LESSON}/placements`;
    const a1 = (await detail(token, "grammar")).groups[0]!;
    const good = { programId: "grammar", groupId: a1.id, levelCode: "A1" };
    for (const placements of [[{ ...good, levelCode: "Z9" }], [{ ...good, programId: "cefr" }], [good, good], [{ ...good, programId: "nope" }]]) {
      expect((await put(path, token, { placements })).status).toBe(400);
    }
    expect((await put("/admin/units/lesson/none/placements", token, { placements: [] })).status).toBe(404);
  });

  it("R3 does not let an editor move a published lesson", async () => {
    const token = await signIn("writer", "lesson.read_draft", "lesson.edit");
    const path = `/admin/units/lesson/${LESSON}/placements`;
    const now = (await get(path, token)).body as UnitPlacement[];
    const kept = now.map(({ programId, groupId, levelCode }) => ({ programId, groupId, levelCode }));
    // Saving what is already there changes nothing and is allowed.
    expect((await put(path, token, { placements: kept })).status).toBe(200);
    expect((await put(path, token, { placements: kept.slice(1) })).status).toBe(403);

    const group = (await detail(token, "grammar")).groups[0]!;
    const units = ((await get("/admin/programs/grammar/units", token)).body as Unit[]).filter((u) => u.groupId === group.id).sort((a, b) => a.position - b.position);
    const reversed = [...units].reverse().map(({ type, id }) => ({ type, id }));
    expect((await put(`/admin/programs/grammar/groups/${group.id}/order`, token, { units: reversed })).status).toBe(403);
  });

  it("AC12 orders the units of a group and the tab follows", async () => {
    const token = await manager();
    const group = (await detail(token, "grammar")).groups[0]!;
    const units = ((await get("/admin/programs/grammar/units", token)).body as Unit[]).filter((u) => u.groupId === group.id).sort((a, b) => a.position - b.position);
    const reversed = [...units].reverse().map(({ type, id }) => ({ type, id }));
    const path = `/admin/programs/grammar/groups/${group.id}/order`;

    expect((await put(path, token, { units: reversed.slice(1) })).status).toBe(409);
    expect((await put(path, token, { units: reversed })).status).toBe(204);
    expect((await roadmapIds("grammar")).slice(0, units.length)).toEqual(reversed.map((u) => u.id));
  });

  it("AC10 adds and edits level scales, and keeps a level that is in use", async () => {
    const token = await manager();
    const created = await post("/admin/level-scales", token, { id: "toeic-band", name: "TOEIC", levels: [{ code: "450", name: "450+" }] });
    expect(created.status).toBe(201);
    const edited = await put("/admin/level-scales/toeic-band", token, { rowVersion: 1, name: "TOEIC", levels: [{ code: "450", name: "450+" }, { code: "650", name: "650+" }] });
    expect((edited.body as LevelScale).levels.map((l) => l.code)).toEqual(["450", "650"]);
    expect((await put("/admin/level-scales/toeic-band", token, { rowVersion: 1, name: "x", levels: [{ code: "1", name: "1" }] })).status).toBe(409);

    const cefr = ((await get("/admin/level-scales", token)).body as LevelScale[]).find((s) => s.id === "cefr")!;
    expect(cefr.levels[0]?.unitCount).toBeGreaterThan(0);
    const removed = await put("/admin/level-scales/cefr", token, { rowVersion: cefr.rowVersion, name: "CEFR", levels: cefr.levels.slice(1).map(({ code, name }) => ({ code, name })) });
    expect(removed.status).toBe(409);
    expect((removed.body as { unitCount: number }).unitCount).toBe(cefr.levels[0]?.unitCount);
    // A program keeps its scale while placements carry its levels.
    const grammar = await detail(token, "grammar");
    expect((await put("/admin/programs/grammar", token, { rowVersion: grammar.rowVersion, name: grammar.name, status: grammar.status, levelScaleId: "toeic-band" })).status).toBe(400);
  });
});

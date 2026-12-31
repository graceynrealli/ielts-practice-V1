import "reflect-metadata";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { buildCourseQuiz, type CourseCard, type CourseLesson, type CourseProgress, type CourseQuestion, type Permission } from "@ielts/shared";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { COURSE_STORE } from "./course-store";
import { PROGRAM_STORE } from "../programs/program-store";
import { MemoryCourseStore } from "./memory-course-store";

const profiles: Record<string, { sub: string; email: string; name: string }> = {
  linh: { sub: "g-linh", email: "linh@example.com", name: "Linh" },
  minh: { sub: "g-minh", email: "minh@example.com", name: "Minh" },
};
const fakeGoogle = { verify: async (token: string) => profiles[token] ?? null };

const card = (word: string): CourseCard => ({ word, pos: "noun", ipa: "kæt", meaningVi: `nghĩa ${word}`, examples: [{ en: word, vi: word }] });
const cards = ["cat", "dog", "hen", "pig"].map(card);
const file = (title = "Bài 1") => ({
  deck: { id: "a1", level: "A1", title: "Từ vựng A1", order: 1 },
  lessons: [{ order: 1, title, cards }],
});
const right = (q: CourseQuestion) => (q.kind === "type_word" ? (q.answers[0] ?? "") : q.answer);

describe("vocabulary course api", () => {
  let app: INestApplication;
  let store: MemoryStore;
  let cms: MemoryCmsStore;

  beforeEach(async () => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = join(__dirname, "../../../../content/lessons");
    store = new MemoryStore();
    cms = new MemoryCmsStore(store);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(COURSE_STORE).useValue(new MemoryCourseStore())
      .overrideProvider(PROGRAM_STORE).useValue(cms.programs)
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
      const user = [...store.users.values()].find((u) => u.email === profiles[who]?.email);
      const role = await cms.createRole({ name: `role-${who}`, permissions });
      await cms.setUserRoles(user?.id ?? "", [role.id]);
    }
    return (res.body as { accessToken: string }).accessToken;
  };
  const get = (path: string, token = "") => http().get(path).set("Authorization", `Bearer ${token}`);
  const post = (path: string, token: string, body: object = {}) => http().post(path).set("Authorization", `Bearer ${token}`).send(body);
  const admin = () => signIn("linh", "vocab.read", "vocab.edit", "vocab.publish");
  const publish = async () => {
    const token = await admin();
    await post("/admin/course/import", token, { file: file(), dryRun: false });
    await post("/admin/course/decks/a1/publish", token);
    return token;
  };

  it("sends a draft for review and takes it back to draft when the cards change", async () => {
    const token = await admin();
    await post("/admin/course/import", token, { file: file(), dryRun: false });
    const sent = await post("/admin/course/lessons/a1-1/submit", token, { rowVersion: 1 });
    expect(sent.body).toMatchObject({ status: "in_review", rowVersion: 2, live: false });
    expect((await post("/admin/course/lessons/a1-1/submit", token, { rowVersion: 1 })).status).toBe(409);

    await post("/admin/course/import", token, { file: file("Bài sửa"), dryRun: false });
    expect((await get("/admin/course/lessons/a1-1", token)).body).toMatchObject({ status: "draft" });

    await post("/admin/course/decks/a1/publish", token);
    expect((await get("/admin/course/lessons/a1-1", token)).body).toMatchObject({ status: "published", live: true });
    // Nothing is waiting any more.
    const rowVersion = (await get("/admin/course/lessons/a1-1", token)).body.rowVersion as number;
    expect((await post("/admin/course/lessons/a1-1/submit", token, { rowVersion })).status).toBe(409);
  });

  it("asks for the edit right to submit", async () => {
    const token = await signIn("minh", "vocab.read");
    expect((await post("/admin/course/lessons/a1-1/submit", token, { rowVersion: 1 })).status).toBe(403);
  });

  it("places a new card lesson in the group of its level", async () => {
    const token = await admin();
    await post("/admin/course/import", token, { file: file(), dryRun: false });
    expect(await cms.programs.listUnits({ unit: { type: "cards", id: "a1-1" } })).toMatchObject([{ programId: "cefr", groupId: "cefr-a1", levelCode: "A1" }]);
    // A second deck of the level gets a group of its own.
    const other = { deck: { id: "a1-food", level: "A1", title: "Đồ ăn", order: 2 }, lessons: [{ order: 1, title: "Bài 1", cards }] };
    await post("/admin/course/import", token, { file: other, dryRun: false });
    const groups = await cms.programs.listGroups("cefr");
    expect(groups.find((g) => g.code === "a1-a1-food")).toMatchObject({ name: "Đồ ăn", deckId: "a1-food" });
  });

  it("creates the deck of a group with the first card lesson placed there", async () => {
    const token = await admin();
    const placement = { programId: "ielts", groupId: "ielts-reading", levelCode: "B1" };
    const body = { file: { deck: { id: "ignored", title: "x", order: 1 }, lessons: [{ order: 1, title: "Bài 1", cards }] }, placement };
    const preview = await post("/admin/course/import", token, { ...body, dryRun: true });
    // Only the CEFR program's decks are served in the learner's course tab (R12).
    expect(preview.body.deck).toEqual({ id: "ielts-reading", level: null, title: "Reading", order: 1 });
    expect((await cms.programs.listGroups("ielts")).find((g) => g.id === "ielts-reading")?.deckId).toBeNull();

    expect((await post("/admin/course/import", token, { ...body, dryRun: false })).status).toBe(200);
    expect((await cms.programs.listGroups("ielts")).find((g) => g.id === "ielts-reading")?.deckId).toBe("ielts-reading");
    expect(await cms.programs.listUnits({ unit: { type: "cards", id: "ielts-reading-1" } })).toMatchObject([placement]);
  });

  it("keeps a deck without a level away from learners and refuses one without a group", async () => {
    const token = await admin();
    const noLevel = { deck: { id: "toeic", title: "TOEIC", order: 1 }, lessons: [{ order: 1, title: "Bài 1", cards }] };
    expect((await post("/admin/course/import", token, { file: noLevel, dryRun: false })).status).toBe(400);
    const placement = { programId: "ielts", groupId: "ielts-chung", levelCode: null };
    expect((await post("/admin/course/import", token, { file: noLevel, dryRun: false, placement })).status).toBe(200);
    expect((await post("/admin/course/decks/ielts-chung/publish", token)).body).toEqual({ published: 1 });
    expect((await get("/admin/course", token)).body).toMatchObject([{ id: "ielts-chung", level: null }]);
    expect((await get("/course/decks")).body).toEqual([]);
    expect((await get("/course/decks/ielts-chung")).status).toBe(404);
    expect((await get("/course/lessons/ielts-chung-1")).status).toBe(404);
  });

  it("does not write over the lessons of a group's deck with a file of another deck", async () => {
    const token = await admin();
    const placement = { programId: "ielts", groupId: "ielts-reading", levelCode: null };
    const of = (id: string, order: number, title: string) => ({ file: { deck: { id, title: "x", order: 1 }, lessons: [{ order, title, cards }] }, placement });
    await post("/admin/course/import", token, { ...of("first", 1, "Bài 1"), dryRun: false });

    const clash = await post("/admin/course/import", token, { ...of("second", 1, "Bài khác"), dryRun: false });
    expect(clash.status).toBe(400);
    expect(clash.body.errors).toMatchObject([{ path: "lessons.0.order" }]);
    expect((await post("/admin/course/import", token, { ...of("second", 2, "Bài khác"), dryRun: false })).status).toBe(200);
    expect((await post("/admin/course/import", token, { ...of("ielts-reading", 1, "Sửa bài 1"), dryRun: false })).status).toBe(200);
  });

  it("refuses a placement that does not exist", async () => {
    const token = await admin();
    const placement = { programId: "ielts", groupId: "cefr-a1", levelCode: null };
    expect((await post("/admin/course/import", token, { file: file(), dryRun: true, placement })).status).toBe(400);
  });

  it("refuses the admin routes without the right permission", async () => {
    expect((await get("/admin/course")).status).toBe(401);
    const token = await signIn("minh", "vocab.read");
    expect((await post("/admin/course/import", token, { file: file(), dryRun: true })).status).toBe(403);
    expect((await post("/admin/course/decks/a1/publish", token)).status).toBe(403);
  });

  it("imports as a draft that learners cannot see until it is published", async () => {
    const token = await admin();
    const dry = await post("/admin/course/import", token, { file: file(), dryRun: true });
    expect(dry.body.lessons).toEqual([{ id: "a1-1", title: "Bài 1", cardCount: 4, action: "create" }]);
    expect((await get("/admin/course", token)).body).toEqual([]);

    await post("/admin/course/import", token, { file: file(), dryRun: false });
    expect((await get("/course/decks")).body).toEqual([]);
    expect((await get("/course/lessons/a1-1")).status).toBe(404);

    expect((await post("/admin/course/decks/a1/publish", token)).body).toEqual({ published: 1 });
    expect((await get("/course/decks")).body).toEqual([expect.objectContaining({ id: "a1", lessonCount: 1, cardCount: 4 })]);
    expect((await get("/course/lessons/a1-1")).body).toMatchObject({ version: 1, title: "Bài 1" });
  });

  it("keeps the published lesson while a new draft waits, and hides on request", async () => {
    const token = await publish();
    const same = await post("/admin/course/import", token, { file: file(), dryRun: false });
    expect(same.body.lessons[0].action).toBe("unchanged");

    await post("/admin/course/import", token, { file: file("Bài mới"), dryRun: false });
    expect((await get("/course/lessons/a1-1")).body.title).toBe("Bài 1");
    const [deck] = (await get("/admin/course", token)).body;
    expect(deck.lessons[0]).toMatchObject({ status: "published_with_draft", title: "Bài mới" });
    expect((await get("/admin/course/decks/a1/export", token)).body.lessons[0].title).toBe("Bài mới");

    const { rowVersion } = deck.lessons[0];
    expect((await post("/admin/course/lessons/a1-1/hide", token, { rowVersion: rowVersion - 1 })).status).toBe(409);
    expect((await post("/admin/course/lessons/a1-1/hide", token, { rowVersion })).body.status).toBe("hidden");
    expect((await get("/course/lessons/a1-1")).status).toBe(404);
  });

  it("does not bring a hidden lesson back with the deck publish", async () => {
    const token = await publish();
    await post("/admin/course/import", token, { file: file("Bài mới"), dryRun: false });
    const { rowVersion } = (await get("/admin/course", token)).body[0].lessons[0];
    await post("/admin/course/lessons/a1-1/hide", token, { rowVersion });
    expect((await post("/admin/course/decks/a1/publish", token)).body).toEqual({ published: 0 });
    expect((await get("/course/lessons/a1-1")).status).toBe(404);
  });

  it("gives no XP for a lesson that is still locked", async () => {
    const token = await admin();
    const two = { ...file(), lessons: [1, 2].map((order) => ({ order, title: `Bài ${order}`, cards })) };
    await post("/admin/course/import", token, { file: two, dryRun: false });
    await post("/admin/course/decks/a1/publish", token);
    const learner = await signIn("minh");
    expect((await post("/me/course/a1-2/cards", learner, { version: 1 })).status).toBe(409);
    await post("/me/course/a1-1/cards", learner, { version: 1 });
    expect((await post("/me/course/a1-2/cards", learner, { version: 1 })).body.xpAwarded).toBe(10);
  });

  it("answers 404 to an id it cannot have", async () => {
    expect((await get("/course/lessons/%00")).status).toBe(404);
    expect((await get("/course/decks/%00")).status).toBe(404);
  });

  it("reports every problem of a bad file", async () => {
    const token = await admin();
    const res = await post("/admin/course/import", token, { file: { ...file(), lessons: [{ order: 1, title: "x", cards: [] }] }, dryRun: true });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].path).toBe("lessons.0.cards");
  });

  it("gives XP once for the cards and once per difficulty, and grades the quiz itself", async () => {
    await publish();
    const token = await signIn("minh");
    const lesson = (await get("/course/lessons/a1-1")).body as CourseLesson;
    const quiz = buildCourseQuiz(lesson.cards, "medium", 5);
    const submit = { version: 1, difficulty: "medium", seed: 5, answers: quiz.map(right) };

    expect((await post("/me/course/a1-1/quiz", token, submit)).status).toBe(409);
    expect((await post("/me/course/a1-1/cards", token, { version: 1 })).body).toEqual({ xpAwarded: 10, totalXp: 10 });
    expect((await post("/me/course/a1-1/cards", token, { version: 1 })).body).toEqual({ xpAwarded: 0, totalXp: 10 });

    const failed = await post("/me/course/a1-1/quiz", token, { ...submit, answers: quiz.map(() => null) });
    expect(failed.body).toMatchObject({ passed: false, score: 0, xpAwarded: 0 });
    expect((await post("/me/course/a1-1/quiz", token, submit)).body).toMatchObject({ passed: true, score: 100, xpAwarded: 20, totalXp: 30 });
    expect((await post("/me/course/a1-1/quiz", token, submit)).body).toMatchObject({ xpAwarded: 0, totalXp: 30 });
    expect((await get("/me/course", token)).body).toEqual([{ lessonId: "a1-1", cardsDone: true, passed: ["medium"], updatedAt: expect.any(String) }]);
    const [row] = (await get("/me/course", token)).body as CourseProgress[];
    expect(Number.isNaN(Date.parse(row?.updatedAt ?? ""))).toBe(false);
    expect((await get("/me/stats", token)).body.totalXp).toBe(30);
  });

  it("refuses a result for another version or with the wrong number of answers", async () => {
    await publish();
    const token = await signIn("minh");
    expect((await post("/me/course/a1-1/cards", token, { version: 2 })).status).toBe(409);
    await post("/me/course/a1-1/cards", token, { version: 1 });
    const res = await post("/me/course/a1-1/quiz", token, { version: 1, difficulty: "easy", seed: 1, answers: [true] });
    expect(res.status).toBe(400);
  });
});

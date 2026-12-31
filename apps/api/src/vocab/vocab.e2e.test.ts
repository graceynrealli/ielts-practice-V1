import "reflect-metadata";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Permission } from "@ielts/shared";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../app.module";
import { GOOGLE_VERIFIER } from "../auth/google-verifier";
import { CMS_STORE } from "../cms/cms-store";
import { MemoryCmsStore } from "../cms/memory-cms-store";
import { MemoryStore } from "../store/memory-store";
import { STORE } from "../store/store";
import { MemoryVocabStore } from "./memory-vocab-store";
import { VOCAB_STORE, type VocabRow } from "./vocab-store";

const profiles: Record<string, { sub: string; email: string; name: string }> = {
  linh: { sub: "g-linh", email: "linh@example.com", name: "Linh" },
  minh: { sub: "g-minh", email: "minh@example.com", name: "Minh" },
};
const fakeGoogle = { verify: async (token: string) => profiles[token] ?? null };

const word = (n: number, over: Partial<VocabRow>): VocabRow => ({
  id: `w${n}`, word: `word${n}`, pos: "n", meaningVi: "nghĩa", level: "A1", topic: "family",
  exampleEn: "An example.", status: "published", reviewedBy: null, rowVersion: 1, ipa: "", programIds: [], updatedAt: new Date("2026-12-29T00:00:00Z"), ...over,
});

describe("admin vocabulary api (read)", () => {
  let app: INestApplication;
  let vocab: MemoryVocabStore;
  let store: MemoryStore;
  let cms: MemoryCmsStore;

  beforeEach(async () => {
    process.env["JWT_SECRET"] = "test-secret-test-secret-test-secret-123";
    process.env["GOOGLE_CLIENT_ID"] = "test-client";
    process.env["LESSONS_DIR"] = join(__dirname, "../../../../content/lessons");
    store = new MemoryStore();
    cms = new MemoryCmsStore(store);
    vocab = new MemoryVocabStore(store, cms);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORE).useValue(store)
      .overrideProvider(CMS_STORE).useValue(cms)
      .overrideProvider(VOCAB_STORE).useValue(vocab)
      .overrideProvider(GOOGLE_VERIFIER).useValue(fakeGoogle)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const signIn = async (who: string): Promise<{ token: string; userId: string }> => {
    const res = await http().post("/auth/google").send({ idToken: who });
    const user = [...store.users.values()].find((u) => u.email === profiles[who]?.email);
    if (!user) throw new Error("no such user");
    return { token: (res.body as { accessToken: string }).accessToken, userId: user.id };
  };
  const signInWith = async (who: string, ...permissions: Permission[]) => {
    const session = await signIn(who);
    const role = await cms.createRole({ name: `role-${who}`, permissions });
    await cms.setUserRoles(session.userId, [role.id]);
    return session;
  };
  const get = (path: string, token: string) => http().get(path).set("Authorization", `Bearer ${token}`);
  const words = (body: unknown): string[] => (body as { items: { word: string }[] }).items.map((w) => w.word);

  it.each(["/admin/vocab", "/admin/vocab/w1"])("answers 401 without a session and 403 without vocab.read: %s", async (path) => {
    vocab.seed([word(1, {})]);
    expect((await http().get(path)).status).toBe(401);
    const { token } = await signInWith("linh", "vocab.edit", "vocab.publish", "lesson.read_draft");
    expect((await get(path, token)).status).toBe(403);
  });

  it("lists words by level then word, with published counts that ignore the filters", async () => {
    vocab.seed([
      word(1, { word: "zebra", level: "A1" }),
      word(2, { word: "apple", level: "A2" }),
      word(3, { word: "mother", level: "A1" }),
      word(4, { word: "uncle", level: "A1", status: "draft" }),
    ]);
    const { token } = await signInWith("linh", "vocab.read");
    const res = await get("/admin/vocab", token);
    expect(res.status).toBe(200);
    expect(words(res.body)).toEqual(["mother", "uncle", "zebra", "apple"]);
    expect(res.body).toMatchObject({ total: 4, page: 1, pageSize: 50, publishedByLevel: { A1: 2, A2: 1, B1: 0, B2: 0, C1: 0, C2: 0 } });
    expect((await get("/admin/vocab?status=draft", token)).body).toMatchObject({ total: 1, publishedByLevel: { A1: 2, A2: 1 } });
  });

  it("searches word and meaning without case, filters and pages", async () => {
    vocab.seed([
      word(1, { word: "mother", meaningVi: "Mẹ", topic: "family" }),
      word(2, { word: "bread", meaningVi: "bánh mì", topic: "food", level: "A2" }),
      word(3, { word: "butter", meaningVi: "bơ", topic: "food", reviewedBy: "someone" }),
    ]);
    const { token } = await signInWith("linh", "vocab.read");
    expect(words((await get("/admin/vocab?q=OTH", token)).body)).toEqual(["mother"]);
    expect(words((await get(`/admin/vocab?q=${encodeURIComponent("mẹ")}`, token)).body)).toEqual(["mother"]);
    expect(words((await get("/admin/vocab?topic=food&level=A1", token)).body)).toEqual(["butter"]);
    expect(words((await get("/admin/vocab?unreviewed=true", token)).body)).toEqual(["mother", "bread"]);
    expect(words((await get("/admin/vocab?unreviewed=false", token)).body)).toEqual(["butter", "mother", "bread"]);
    const page = await get("/admin/vocab?page=2&pageSize=2", token);
    expect(words(page.body)).toEqual(["bread"]);
    expect(page.body).toMatchObject({ total: 3, page: 2, pageSize: 2 });
  });

  it("answers 400 with one error per bad field", async () => {
    const { token } = await signInWith("linh", "vocab.read");
    const res = await get("/admin/vocab?pageSize=500&level=D1", token);
    expect(res.status).toBe(400);
    expect((res.body as { errors: { path: string }[] }).errors.map((e) => e.path).sort()).toEqual(["level", "pageSize"]);
  });

  it("answers 400, not 500, for a huge page or a NUL byte in the search", async () => {
    const { token } = await signInWith("linh", "vocab.read");
    expect((await get("/admin/vocab?page=1000000000000000000", token)).status).toBe(400);
    expect((await get("/admin/vocab?q=a%00b", token)).status).toBe(400);
  });

  it("returns one word with its reviewer's name", async () => {
    const reviewer = await signIn("minh");
    vocab.seed([word(1, { word: "mother", reviewedBy: reviewer.userId }), word(2, { reviewedBy: "gone" })]);
    const { token } = await signInWith("linh", "vocab.read");
    const res = await get("/admin/vocab/w1", token);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: "w1", word: "mother", pos: "n", meaningVi: "nghĩa", level: "A1", topic: "family", exampleEn: "An example.", ipa: "", programIds: [], spellable: true,
      status: "published", reviewedBy: { id: reviewer.userId, name: "Minh" }, rowVersion: 1, updatedAt: "2026-12-29T00:00:00.000Z",
    });
    // A reviewer whose account is gone still counts as reviewed.
    expect((await get("/admin/vocab/w2", token)).body).toMatchObject({ reviewedBy: { id: "gone", name: "" } });
    expect((await get("/admin/vocab/nope", token)).status).toBe(404);
  });
});

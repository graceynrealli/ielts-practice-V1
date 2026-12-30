import "reflect-metadata";
import { join } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { AdminVocabWord, Permission } from "@ielts/shared";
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

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const fields = { pos: "n", meaningVi: "mẹ", level: "A1", topic: "family", exampleEn: "My mother is kind." } as const;
const row = (n: number, over: Partial<VocabRow> = {}): VocabRow => ({
  id: uuid(n), word: `word${"abcdefgh"[n]}`, ...fields, status: "draft", reviewedBy: null, rowVersion: 1, updatedAt: new Date("2026-12-29T00:00:00Z"), ...over,
});

const EDITOR: Permission[] = ["vocab.read", "vocab.edit"];
const PUBLISHER: Permission[] = ["vocab.read", "vocab.publish"];

describe("admin vocabulary api (write)", () => {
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
  const signInWith = async (who: string, permissions: Permission[]) => {
    const res = await http().post("/auth/google").send({ idToken: who });
    const user = [...store.users.values()].find((u) => u.email === profiles[who]?.email);
    if (!user) throw new Error("no such user");
    const role = await cms.createRole({ name: `role-${who}`, permissions });
    await cms.setUserRoles(user.id, [role.id]);
    const token = (res.body as { accessToken: string }).accessToken;
    const auth = { Authorization: `Bearer ${token}` };
    return {
      userId: user.id,
      post: (path: string, body: object) => http().post(path).set(auth).send(body),
      put: (path: string, body: object) => http().put(path).set(auth).send(body),
      get: (path: string) => http().get(path).set(auth),
    };
  };
  const saved = async (n: number): Promise<VocabRow> => {
    const found = await vocab.get(uuid(n));
    if (!found) throw new Error("missing row");
    return found;
  };
  const actions = async () => (await cms.listAudit(100)).filter((a) => a.entity === "vocab").map((a) => `${a.action}:${a.entityId}`).reverse();

  const one = `/admin/vocab/${uuid(1)}`;
  const writes: [string, "post" | "put", string, Permission, object][] = [
    ["create", "post", "/admin/vocab", "vocab.edit", { ...fields, word: "uncle" }],
    ["edit", "put", one, "vocab.edit", { ...fields, rowVersion: 1 }],
    ["submit", "post", `${one}/submit`, "vocab.edit", { rowVersion: 1 }],
    ["publish", "post", `${one}/publish`, "vocab.publish", { rowVersion: 1 }],
    ["hide", "post", `${one}/hide`, "vocab.publish", { rowVersion: 1 }],
    ["bulk", "post", "/admin/vocab/bulk", "vocab.publish", { action: "review", items: [{ id: uuid(1), rowVersion: 1 }] }],
  ];

  it.each(writes)("AC1 %s: 401 without a session, 403 without the permission", async (_name, method, path, needed, body) => {
    vocab.seed([row(1)]);
    expect((await http()[method](path).send(body)).status).toBe(401);
    const all: Permission[] = ["vocab.read", "vocab.edit", "vocab.publish"];
    const missing = await signInWith("linh", all.filter((p) => p !== needed));
    expect((await missing[method](path, body)).status).toBe(403);
    // The write permission alone is not enough either: vocab.read comes with it.
    const noRead = await signInWith("minh", [needed]);
    expect((await noRead[method](path, body)).status).toBe(403);
    expect(await actions()).toEqual([]);
  });

  it("AC3 creates a draft, rejects bad fields and duplicates", async () => {
    const editor = await signInWith("linh", EDITOR);
    const created = await editor.post("/admin/vocab", { ...fields, word: "mother" });
    expect(created.status).toBe(201);
    const word = created.body as AdminVocabWord;
    expect(word).toMatchObject({ ...fields, word: "mother", status: "draft", reviewedBy: null, rowVersion: 1 });
    const bad = await editor.post("/admin/vocab", { ...fields, word: "Mo", level: "D1" });
    expect(bad.status).toBe(400);
    expect((bad.body as { errors: { path: string }[] }).errors.map((e) => e.path).sort()).toEqual(["level", "word"]);
    const again = await editor.post("/admin/vocab", { ...fields, word: "mother" });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ message: expect.any(String), existingId: word.id });
    expect(await actions()).toEqual([`vocab.create:${word.id}`]);
  });

  it("AC4 an editor can edit and submit, but not touch a published word", async () => {
    vocab.seed([row(1), row(2, { status: "published" })]);
    const editor = await signInWith("linh", EDITOR);
    expect((await editor.put(`/admin/vocab/${uuid(2)}`, { ...fields, rowVersion: 1 })).status).toBe(403);
    expect((await editor.post(`/admin/vocab/${uuid(1)}/publish`, { rowVersion: 1 })).status).toBe(403);
    expect((await editor.post(`/admin/vocab/${uuid(2)}/hide`, { rowVersion: 1 })).status).toBe(403);
    const submitted = await editor.post(`${one}/submit`, { rowVersion: 1 });
    expect(submitted.status).toBe(200);
    expect(submitted.body).toMatchObject({ status: "in_review", rowVersion: 2 });
  });

  it("R1a an edit of a draft or in_review word returns it to draft without a reviewer", async () => {
    vocab.seed([row(1, { status: "in_review", reviewedBy: "someone" })]);
    const editor = await signInWith("linh", EDITOR);
    const res = await editor.put(one, { ...fields, meaningVi: "má", rowVersion: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ meaningVi: "má", status: "draft", reviewedBy: null, rowVersion: 2 });
    const [entry] = await cms.listAudit(1);
    expect(entry).toMatchObject({
      action: "vocab.update", entity: "vocab", actorId: editor.userId,
      detail: { before: { meaningVi: "mẹ", status: "in_review", reviewedBy: "someone" }, after: { meaningVi: "má", status: "draft", reviewedBy: null } },
    });
  });

  it("R7 an edit of a published word keeps it published and records the editor as reviewer", async () => {
    vocab.seed([row(1, { status: "published" })]);
    const publisher = await signInWith("linh", PUBLISHER);
    const res = await publisher.put(one, { ...fields, meaningVi: "má", rowVersion: 1 });
    expect(res.body).toMatchObject({ meaningVi: "má", status: "published", reviewedBy: { id: publisher.userId, name: "Linh" } });
  });

  it("publishes a draft, hides it keeping the reviewer, and refuses the wrong status", async () => {
    vocab.seed([row(1)]);
    const publisher = await signInWith("linh", PUBLISHER);
    const wrong = await publisher.post(`${one}/hide`, { rowVersion: 1 });
    expect(wrong.status).toBe(409);
    expect(wrong.body).toMatchObject({ reason: "wrong_status", status: "draft", rowVersion: 1, message: expect.any(String) });
    const published = await publisher.post(`${one}/publish`, { rowVersion: 1 });
    expect(published.status).toBe(200);
    expect(published.body).toMatchObject({ status: "published", reviewedBy: { id: publisher.userId }, rowVersion: 2 });
    const hidden = await publisher.post(`${one}/hide`, { rowVersion: 2 });
    expect(hidden.status).toBe(200);
    expect(hidden.body).toMatchObject({ status: "draft", reviewedBy: { id: publisher.userId }, rowVersion: 3 });
    expect(await actions()).toEqual([`vocab.publish:${uuid(1)}`, `vocab.hide:${uuid(1)}`]);
  });

  it("AC7 refuses a change of word, AC8 answers 409 with the current word to the second writer", async () => {
    vocab.seed([row(1)]);
    const editor = await signInWith("linh", EDITOR);
    const renamed = await editor.put(one, { ...fields, word: "other", rowVersion: 1 });
    expect(renamed.status).toBe(400);
    expect((renamed.body as { errors: { path: string }[] }).errors.map((e) => e.path)).toEqual(["word"]);
    expect((await editor.put(one, { ...fields, meaningVi: "má", rowVersion: 1 })).status).toBe(200);
    const late = await editor.put(one, { ...fields, meaningVi: "u", rowVersion: 1 });
    expect(late.status).toBe(409);
    expect(late.body).toMatchObject({ reason: "stale", meaningVi: "má", rowVersion: 2, message: expect.any(String) });
    expect((await saved(1)).meaningVi).toBe("má");
  });

  it("AC8 answers 409, not 403, when the word was published while an editor was typing", async () => {
    vocab.seed([row(1, { status: "published", rowVersion: 2 })]);
    const editor = await signInWith("linh", EDITOR);
    const late = await editor.put(one, { ...fields, rowVersion: 1 });
    expect(late.status).toBe(409);
    expect(late.body).toMatchObject({ reason: "stale", status: "published", rowVersion: 2 });
    // With the current version the permission still decides.
    expect((await editor.put(one, { ...fields, rowVersion: 2 })).status).toBe(403);
  });

  it("answers 404 for an unknown id", async () => {
    const publisher = await signInWith("linh", [...EDITOR, "vocab.publish"]);
    const missing = `/admin/vocab/${uuid(7)}`;
    expect((await publisher.put(missing, { ...fields, rowVersion: 1 })).status).toBe(404);
    for (const action of ["submit", "publish", "hide"]) expect((await publisher.post(`${missing}/${action}`, { rowVersion: 1 })).status).toBe(404);
  });

  it("AC9 AC10 reviews many words at once, one reviewer and one audit row each", async () => {
    vocab.seed([row(1), row(2, { status: "published" }), row(3)]);
    const publisher = await signInWith("linh", PUBLISHER);
    const res = await publisher.post("/admin/vocab/bulk", {
      action: "review",
      items: [{ id: uuid(1), rowVersion: 1 }, { id: uuid(2), rowVersion: 1 }, { id: uuid(3), rowVersion: 9 }, { id: uuid(7), rowVersion: 1 }],
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ done: [uuid(1), uuid(2)], failed: [{ id: uuid(3), reason: "stale" }, { id: uuid(7), reason: "not_found" }] });
    expect(await saved(1)).toMatchObject({ status: "draft", reviewedBy: publisher.userId, rowVersion: 2 });
    expect(await saved(2)).toMatchObject({ status: "published", reviewedBy: publisher.userId, rowVersion: 2 });
    expect((await saved(3)).reviewedBy).toBeNull();
    expect(await actions()).toEqual([`vocab.review:${uuid(1)}`, `vocab.review:${uuid(2)}`]);
  });

  it("bulk publish and hide follow the single-word status rules", async () => {
    vocab.seed([row(1), row(2, { status: "published" })]);
    const publisher = await signInWith("linh", PUBLISHER);
    const items = [{ id: uuid(1), rowVersion: 1 }, { id: uuid(2), rowVersion: 1 }];
    const published = await publisher.post("/admin/vocab/bulk", { action: "publish", items });
    expect(published.body).toEqual({ done: [uuid(1)], failed: [{ id: uuid(2), reason: "wrong_status" }] });
    const hidden = await publisher.post("/admin/vocab/bulk", { action: "hide", items: [{ id: uuid(1), rowVersion: 2 }] });
    expect(hidden.body).toEqual({ done: [uuid(1)], failed: [] });
    expect((await publisher.post("/admin/vocab/bulk", { action: "hide", items: [] })).status).toBe(400);
  });
});

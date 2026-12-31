import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaGamesStore } from "../games/prisma-games-store";
import { PrismaVocabStore } from "./prisma-vocab-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("PrismaVocabStore writes (postgres)", () => {
  const store = new PrismaVocabStore();
  const games = new PrismaGamesStore();
  const db = new PrismaClient();
  // Letters only, so the words pass for real ones and stay apart from seeded words.
  const tag = Date.now().toString(26).replace(/[0-9]/g, (d) => "qrstuvwxyz"[Number(d)] ?? "q").slice(-6);
  const actor = randomUUID();
  const draft = (suffix: string) => ({ word: `${tag}${suffix}`, pos: "n", meaningVi: "Nghĩa", level: "C2" as const, topic: "family", exampleEn: "Example.", ipa: "", programIds: ["ielts"] });
  const make = async (suffix: string): Promise<string> => {
    const result = await store.create(draft(suffix), actor);
    if (!("row" in result)) throw new Error("not created");
    return result.row.id;
  };
  const audit = (entityId: string) => db.auditLog.findMany({ where: { entity: "vocab", entityId }, orderBy: { createdAt: "asc" } });

  beforeAll(async () => {
    await db.vocabItem.deleteMany({ where: { word: { startsWith: tag } } });
  });

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { actorId: actor } });
    await db.vocabItem.deleteMany({ where: { word: { startsWith: tag } } });
    await db.$disconnect();
    await store.onModuleDestroy();
    await games.onModuleDestroy();
  });

  it("creates one word when two requests race, and names the existing one", async () => {
    const [a, b] = await Promise.all([store.create(draft("race"), actor), store.create(draft("race"), actor)]);
    const created = [a, b].flatMap((r) => ("row" in r ? [r.row.id] : []));
    const existing = [a, b].flatMap((r) => ("existingId" in r ? [r.existingId] : []));
    expect(created).toHaveLength(1);
    expect(existing).toEqual(created);
    expect(await audit(created[0] ?? "")).toHaveLength(1);
  });

  it("AC8 lets only one of two parallel writes with the same rowVersion through", async () => {
    const id = await make("par");
    const write = (meaningVi: string) => store.change(id, { rowVersion: 1, statuses: ["draft"] }, { meaningVi }, actor, "vocab.update");
    const results = await Promise.all([write("một"), write("hai")]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await store.get(id))?.rowVersion).toBe(2);
    expect((await audit(id)).map((a) => a.action)).toEqual(["vocab.create", "vocab.update"]);
  });

  it("does not write when the status does not match", async () => {
    const id = await make("status");
    expect(await store.change(id, { rowVersion: 1, statuses: ["published"] }, { status: "draft" }, actor, "vocab.hide")).toBeNull();
    expect(await audit(id)).toHaveLength(1);
  });

  it("AC5 AC6 the games see published words with the new meaning, and a running ván keeps a hidden word", async () => {
    const id = await make("game");
    const dealt = async () => (await games.listPublishedWords()).filter((w) => w.id === id);
    expect(await dealt()).toEqual([]);
    await store.change(id, { rowVersion: 1, statuses: ["draft"] }, { status: "published", reviewedBy: actor }, actor, "vocab.publish");
    await store.change(id, { rowVersion: 2, statuses: ["published"] }, { meaningVi: "Nghĩa mới" }, actor, "vocab.update");
    expect((await dealt()).map((w) => w.meaningVi)).toEqual(["Nghĩa mới"]);
    await store.change(id, { rowVersion: 3, statuses: ["published"] }, { status: "draft" }, actor, "vocab.hide");
    expect(await dealt()).toEqual([]);
    expect((await games.getWordsByIds([id])).map((w) => w.word)).toEqual([`${tag}game`]);
  });
});

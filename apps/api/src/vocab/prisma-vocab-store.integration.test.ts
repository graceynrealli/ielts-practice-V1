import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaVocabStore } from "./prisma-vocab-store";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
describe.skipIf(!process.env["DATABASE_URL"])("PrismaVocabStore (postgres)", () => {
  const store = new PrismaVocabStore();
  const db = new PrismaClient();
  // "zz" topics keep these rows apart from seeded words.
  const topic = `zz${Date.now().toString(36).replace(/[0-9]/g, "a")}`;
  const row = (word: string, over: Record<string, unknown> = {}) => ({
    word: `${topic}${word}`, pos: "n", meaningVi: "Nghĩa", level: "C2", topicKey: topic, exampleEn: "Example.", wordLength: 5, status: "published", ...over,
  });

  beforeAll(async () => {
    await db.vocabItem.createMany({
      data: [row("b"), row("a", { level: "C1", meaningVi: "giảm 50% giá" }), row("c", { status: "draft", reviewedBy: "u1" })],
    });
  });

  afterAll(async () => {
    await db.vocabItem.deleteMany({ where: { topicKey: topic } });
    await db.$disconnect();
    await store.onModuleDestroy();
  });

  const page = { skip: 0, take: 50 };
  const names = async (filter: Parameters<PrismaVocabStore["list"]>[0]) => (await store.list({ topic, ...filter }, page)).rows.map((r) => r.word.slice(topic.length));

  it("sorts by level then word, filters and searches without case", async () => {
    expect(await names({})).toEqual(["a", "b", "c"]);
    expect(await names({ level: "C2" })).toEqual(["b", "c"]);
    expect(await names({ status: "draft" })).toEqual(["c"]);
    expect(await names({ unreviewed: true })).toEqual(["a", "b"]);
    expect(await names({ q: "NGHĨA" })).toEqual(["b", "c"]);
    expect((await store.list({ topic }, { skip: 2, take: 2 }))).toMatchObject({ total: 3, rows: [{ topic }] });
  });

  it("treats % and _ in the search as plain characters", async () => {
    expect(await names({ q: "50%" })).toEqual(["a"]);
    expect(await names({ q: "%" })).toEqual(["a"]);
    expect(await names({ q: "_" })).toEqual([]);
  });

  it("counts published words per level and finds one by id", async () => {
    const counts = await store.countPublishedByLevel();
    expect(counts["C2"]).toBeGreaterThanOrEqual(1);
    const [first] = (await store.list({ topic }, page)).rows;
    expect(await store.get(first?.id ?? "")).toEqual(first);
    expect(await store.get("nope")).toBeNull();
  });
});

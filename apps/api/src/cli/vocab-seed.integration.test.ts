import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { seedVocab, type VocabSeedRow } from "./vocab-seed";

// Runs only when DATABASE_URL points at a migrated Postgres (see docs/setup-local.md).
// The empty-table case is left to the unit test: other suites share this table.
describe.skipIf(!process.env["DATABASE_URL"])("seedVocab (postgres)", () => {
  const db = new PrismaClient();
  const tag = Date.now().toString(26).replace(/[0-9]/g, (d) => "qrstuvwxyz"[Number(d)] ?? "q").slice(-6);
  const row = (suffix: string, meaningVi = "nghĩa file"): VocabSeedRow => ({
    word: `${tag}${suffix}`, pos: "n", meaningVi, level: "C2", topicKey: "family", exampleEn: "Example.", wordLength: `${tag}${suffix}`.length,
  });

  afterAll(async () => {
    await db.vocabItem.deleteMany({ where: { word: { startsWith: tag } } });
    await db.$disconnect();
  });

  it("AC11 keeps edited and hidden words and adds new ones as draft", async () => {
    await db.vocabItem.createMany({
      data: [
        { ...row("edit", "nghĩa đã sửa"), status: "published" },
        { ...row("hide"), status: "draft", reviewedBy: "u1" },
      ],
    });
    expect(await seedVocab(db, [row("edit"), row("hide"), row("new")], true)).toEqual({ count: 1, status: "draft" });
    const found = await db.vocabItem.findMany({ where: { word: { startsWith: tag } }, orderBy: { word: "asc" }, select: { meaningVi: true, status: true, reviewedBy: true } });
    expect(found).toEqual([
      { meaningVi: "nghĩa đã sửa", status: "published", reviewedBy: null },
      { meaningVi: "nghĩa file", status: "draft", reviewedBy: "u1" },
      { meaningVi: "nghĩa file", status: "draft", reviewedBy: null },
    ]);
  });
});

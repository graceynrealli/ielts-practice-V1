import { describe, expect, it } from "vitest";
import { seedVocab, type VocabSeedDb, type VocabSeedRow } from "./vocab-seed";

const row = (word: string): VocabSeedRow => ({ word, pos: "n", meaningVi: "nghĩa", level: "A1", topicKey: "family", exampleEn: "Example.", wordLength: word.length });

/** Stands in for the table: skips words it already has, like `skipDuplicates`. */
const table = (...existing: string[]) => {
  const words = new Map(existing.map((word) => [word, "kept"]));
  const programs: string[] = [];
  const db: VocabSeedDb = {
    vocabItem: {
      count: async () => words.size,
      createManyAndReturn: async ({ data }) => {
        const added = data.filter((item) => !words.has(item.word));
        for (const item of added) words.set(item.word, item.status);
        return added.map((item) => ({ id: item.word }));
      },
    },
    vocabItemProgram: { createMany: async ({ data }) => void programs.push(...data.map((d) => `${d.vocabId}:${d.programId}`)) },
  };
  return { db, words, programs };
};

describe("seedVocab (FEAT-027 R10)", () => {
  it("publishes into an empty table when asked to", async () => {
    const { db, words } = table();
    expect(await seedVocab(db, [row("mother"), row("uncle")], true)).toEqual({ count: 2, status: "published" });
    expect([...words.values()]).toEqual(["published", "published"]);
  });

  it("adds new words as draft once the table has words, leaving the rest alone", async () => {
    const { db, words, programs } = table("mother");
    expect(await seedVocab(db, [row("mother"), row("uncle")], true)).toEqual({ count: 1, status: "draft" });
    expect(programs).toEqual(["uncle:ielts"]);
    expect(Object.fromEntries(words)).toEqual({ mother: "kept", uncle: "draft" });
  });

  it("stays draft without --publish, even into an empty table", async () => {
    const { db } = table();
    expect(await seedVocab(db, [row("mother")], false)).toEqual({ count: 1, status: "draft" });
  });
});

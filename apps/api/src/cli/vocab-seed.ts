import type { VocabStatus } from "@ielts/shared";

const SEED_PROGRAM = "ielts";

export type VocabSeedRow = {
  word: string;
  pos: string;
  meaningVi: string;
  level: string;
  topicKey: string;
  exampleEn: string;
  wordLength: number;
};

/** The slice of PrismaClient the seed needs. */
export type VocabSeedDb = {
  vocabItem: {
    count(): Promise<number>;
    createManyAndReturn(args: { data: (VocabSeedRow & { status: VocabStatus })[]; skipDuplicates: boolean; select: { id: true } }): Promise<{ id: string }[]>;
  };
  vocabItemProgram: { createMany(args: { data: { vocabId: string; programId: string }[] }): Promise<unknown> };
};

/**
 * Adds the words the table does not have yet; existing rows are never touched.
 * `publishIfEmpty` publishes a first load (fresh install, dev machine). Once the table has words, new ones arrive as
 * `draft` and are published in /admin (FEAT-027 R10).
 */
export const seedVocab = async (db: VocabSeedDb, rows: readonly VocabSeedRow[], publishIfEmpty: boolean): Promise<{ count: number; status: VocabStatus }> => {
  const status: VocabStatus = publishIfEmpty && (await db.vocabItem.count()) === 0 ? "published" : "draft";
  const added = await db.vocabItem.createManyAndReturn({ data: rows.map((row) => ({ ...row, status })), skipDuplicates: true, select: { id: true } });
  // The seed files are IELTS words, like those the migration already had (FEAT-038).
  if (added.length) await db.vocabItemProgram.createMany({ data: added.map(({ id }) => ({ vocabId: id, programId: SEED_PROGRAM })) });
  return { count: added.length, status };
};

import type { VocabStatus } from "@ielts/shared";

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
    createMany(args: { data: (VocabSeedRow & { status: VocabStatus })[]; skipDuplicates: boolean }): Promise<{ count: number }>;
  };
};

/**
 * Adds the words the table does not have yet; existing rows are never touched.
 * `publishIfEmpty` publishes a first load (fresh install, dev machine). Once the table has words, new ones arrive as
 * `draft` and are published in /admin (FEAT-027 R10).
 */
export const seedVocab = async (db: VocabSeedDb, rows: readonly VocabSeedRow[], publishIfEmpty: boolean): Promise<{ count: number; status: VocabStatus }> => {
  const status: VocabStatus = publishIfEmpty && (await db.vocabItem.count()) === 0 ? "published" : "draft";
  const { count } = await db.vocabItem.createMany({ data: rows.map((row) => ({ ...row, status })), skipDuplicates: true });
  return { count, status };
};

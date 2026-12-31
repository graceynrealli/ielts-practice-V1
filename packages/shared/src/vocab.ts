import { z } from "zod";

export const VOCAB_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const vocabLevelSchema = z.enum(VOCAB_LEVELS);
export type VocabLevel = z.infer<typeof vocabLevelSchema>;

export const vocabStatusSchema = z.enum(["draft", "in_review", "published"]);
export type VocabStatus = z.infer<typeof vocabStatusSchema>;

export const vocabPosSchema = z.enum(["n", "v", "adj", "adv", "pron", "prep", "conj", "phrase"]);

/** Lowercase letters only: the word games lay words out letter by letter. */
export const vocabWordSchema = z.string().regex(/^[a-z]{3,12}$/, "word must be 3-12 lowercase letters a-z");

export const vocabSeedWordSchema = z.object({
  word: vocabWordSchema,
  pos: vocabPosSchema,
  meaningVi: z.string().min(1).max(80),
  topic: z.string().regex(/^[a-z]+$/),
  exampleEn: z.string().min(3).max(160),
});
export type VocabSeedWord = z.infer<typeof vocabSeedWordSchema>;

/** One content/vocab/<level>.json file. */
export const vocabSeedFileSchema = z
  .object({ level: vocabLevelSchema, words: z.array(vocabSeedWordSchema).min(1) })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.words.forEach((entry, index) => {
      if (seen.has(entry.word)) ctx.addIssue({ code: "custom", path: ["words", index, "word"], message: `duplicate word "${entry.word}"` });
      seen.add(entry.word);
    });
  });
export type VocabSeedFile = z.infer<typeof vocabSeedFileSchema>;

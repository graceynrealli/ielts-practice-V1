import { z } from "zod";
import { VOCAB_TOPIC_LABELS } from "./games/core/topics";
import { vocabLevelSchema, vocabStatusSchema, type VocabLevel, type VocabStatus } from "./vocab";

/** Admin vocabulary screens (FEAT-027). */

export const VOCAB_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 80;
// Both would otherwise reach the database and fail there as a 500.
const MAX_PAGE = 100_000;
const hasNoNul = (text: string): boolean => !text.includes("\u0000");

export const vocabTopicSchema = z.enum(Object.keys(VOCAB_TOPIC_LABELS) as [string, ...string[]]);

/** GET /admin/vocab. Every value arrives as a query string. */
export const adminVocabQuerySchema = z.object({
  q: z.string().trim().max(MAX_SEARCH_LENGTH).refine(hasNoNul).optional(),
  level: vocabLevelSchema.optional(),
  topic: vocabTopicSchema.optional(),
  status: vocabStatusSchema.optional(),
  unreviewed: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(VOCAB_PAGE_SIZE),
});
export type AdminVocabQuery = z.infer<typeof adminVocabQuerySchema>;

export type AdminVocabWord = {
  id: string;
  word: string;
  pos: string;
  meaningVi: string;
  level: VocabLevel;
  topic: string;
  exampleEn: string;
  status: VocabStatus;
  reviewedBy: { id: string; name: string } | null;
  rowVersion: number;
  updatedAt: string;
};

export type AdminVocabPage = {
  items: AdminVocabWord[];
  total: number;
  page: number;
  pageSize: number;
  publishedByLevel: Record<VocabLevel, number>;
};

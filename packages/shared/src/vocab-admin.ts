import { z } from "zod";
import { VOCAB_TOPIC_LABELS } from "./games/core/topics";
import { vocabLevelSchema, vocabPosSchema, vocabStatusSchema, vocabWordSchema, type VocabLevel, type VocabStatus } from "./vocab";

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

const MAX_MEANING_LENGTH = 80;
const MIN_EXAMPLE_LENGTH = 3;
const MAX_EXAMPLE_LENGTH = 160;
const MAX_BULK_ITEMS = 100;

/** The fields an admin writes, with the limits of vocabSeedWordSchema. Messages are shown next to the field. */
const vocabFields = {
  pos: z.enum(vocabPosSchema.options, { message: "Chọn từ loại." }),
  meaningVi: z
    .string({ message: "Nhập nghĩa của từ." })
    .trim()
    .min(1, "Nhập nghĩa của từ.")
    .max(MAX_MEANING_LENGTH, `Nghĩa tối đa ${MAX_MEANING_LENGTH} ký tự.`)
    .refine(hasNoNul, "Nghĩa có ký tự không hợp lệ."),
  level: z.enum(vocabLevelSchema.options, { message: "Chọn cấp độ." }),
  topic: z.enum(vocabTopicSchema.options, { message: "Chọn chủ đề." }),
  exampleEn: z
    .string({ message: "Nhập câu ví dụ." })
    .trim()
    .min(MIN_EXAMPLE_LENGTH, `Câu ví dụ cần ít nhất ${MIN_EXAMPLE_LENGTH} ký tự.`)
    .max(MAX_EXAMPLE_LENGTH, `Câu ví dụ tối đa ${MAX_EXAMPLE_LENGTH} ký tự.`)
    .refine(hasNoNul, "Câu ví dụ có ký tự không hợp lệ."),
};
const rowVersion = z.number().int().min(1);

const WORD_MESSAGE = "Từ gồm 3-12 chữ thường a-z, không dấu.";
const word = z.string({ message: WORD_MESSAGE }).refine((value) => vocabWordSchema.safeParse(value).success, WORD_MESSAGE);

/** POST /admin/vocab. */
export const vocabNewWordSchema = z
  .object({ ...vocabFields, word })
  .strict();
export type VocabNewWord = z.infer<typeof vocabNewWordSchema>;

/** PUT /admin/vocab/{id}. Strict, so sending `word` is refused. */
export const vocabEditSchema = z.object({ ...vocabFields, rowVersion }).strict();
export type VocabEdit = z.infer<typeof vocabEditSchema>;

/** POST /admin/vocab/{id}/submit, publish and hide. */
export const vocabRowVersionSchema = z.object({ rowVersion }).strict();

export const vocabBulkActionSchema = z.enum(["review", "publish", "hide"]);
export type VocabBulkAction = z.infer<typeof vocabBulkActionSchema>;

/** POST /admin/vocab/bulk. */
export const vocabBulkSchema = z
  .object({
    action: vocabBulkActionSchema,
    items: z.array(z.object({ id: z.string().uuid(), rowVersion }).strict()).min(1).max(MAX_BULK_ITEMS),
  })
  .strict();

export type VocabWriteFailure = "not_found" | "stale" | "wrong_status";
export type VocabBulkResult = { done: string[]; failed: { id: string; reason: VocabWriteFailure }[] };

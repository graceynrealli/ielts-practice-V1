import { z } from "zod";
import { vocabLevelSchema, vocabPosSchema, vocabStatusSchema, type VocabLevel, type VocabStatus } from "./vocab";

/** Admin vocabulary screens (FEAT-027). */

export const VOCAB_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 80;
// Both would otherwise reach the database and fail there as a 500.
const MAX_PAGE = 100_000;
const hasNoNul = (text: string): boolean => !text.includes("\u0000");

/** A topic key; which keys exist is kept in the database (FEAT-038 AC22). Clients check the same pattern. */
export const vocabTopicSchema = z.string().regex(/^[a-z]{1,30}$/);

/** GET /admin/vocab. Every value arrives as a query string. */
export const adminVocabQuerySchema = z.object({
  q: z.string().trim().max(MAX_SEARCH_LENGTH).refine(hasNoNul).optional(),
  level: vocabLevelSchema.optional(),
  topic: vocabTopicSchema.optional(),
  status: vocabStatusSchema.optional(),
  program: z.string().max(40).regex(/^[a-z0-9-]+$/).optional(),
  unreviewed: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(VOCAB_PAGE_SIZE),
});
export type AdminVocabQuery = z.infer<typeof adminVocabQuerySchema>;

export type AdminVocabWord = {
  id: string;
  word: string;
  /** null only on a draft that is not filled in yet, as are `level` and `topic`. */
  pos: string | null;
  meaningVi: string;
  level: VocabLevel | null;
  topic: string | null;
  exampleEn: string;
  ipa: string;
  programIds: string[];
  /** Ghép chữ, Tìm từ and Bắn chữ can use it (R10). */
  spellable: boolean;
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
const MAX_EXAMPLE_LENGTH = 160;
const MAX_IPA_LENGTH = 80;
const MAX_WORD_LENGTH = 40;
const MAX_PROGRAMS = 20;
const MAX_BULK_ITEMS = 100;

const text = (max: number, tooLong: string, invalid: string) => z.string().trim().max(max, tooLong).refine(hasNoNul, invalid);

/** The fields an admin writes. Only the meaning is needed to keep a draft (R9). Messages are shown next to the field. */
const vocabFields = {
  pos: z.enum(vocabPosSchema.options, { message: "Chọn từ loại." }).nullable().default(null),
  meaningVi: z
    .string({ message: "Nhập nghĩa của từ." })
    .trim()
    .min(1, "Nhập nghĩa của từ.")
    .max(MAX_MEANING_LENGTH, `Nghĩa tối đa ${MAX_MEANING_LENGTH} ký tự.`)
    .refine(hasNoNul, "Nghĩa có ký tự không hợp lệ."),
  level: z.enum(vocabLevelSchema.options, { message: "Chọn cấp độ." }).nullable().default(null),
  topic: z.string({ message: "Chọn chủ đề." }).regex(/^[a-z]{1,30}$/, "Chọn chủ đề.").nullable().default(null),
  exampleEn: text(MAX_EXAMPLE_LENGTH, `Câu ví dụ tối đa ${MAX_EXAMPLE_LENGTH} ký tự.`, "Câu ví dụ có ký tự không hợp lệ.").default(""),
  ipa: text(MAX_IPA_LENGTH, `Phiên âm tối đa ${MAX_IPA_LENGTH} ký tự.`, "Phiên âm có ký tự không hợp lệ.").default(""),
};
const programIds = z.array(z.string().max(40).regex(/^[a-z0-9-]+$/, "Mã khoá không hợp lệ.")).max(MAX_PROGRAMS);
const rowVersion = z.number().int().min(1);

const WORD_MESSAGE = `Từ gồm chữ thường a-z, có thể có dấu cách, gạch nối hoặc dấu nháy, tối đa ${MAX_WORD_LENGTH} ký tự.`;
const word = z.string({ message: WORD_MESSAGE }).trim().max(MAX_WORD_LENGTH, WORD_MESSAGE).regex(/^[a-z]+([ '-][a-z]+)*$/, WORD_MESSAGE);

/** POST /admin/vocab. */
export const vocabNewWordSchema = z
  .object({ ...vocabFields, word, programIds: programIds.default([]) })
  .strict();
export type VocabNewWord = z.input<typeof vocabNewWordSchema>;

/** PUT /admin/vocab/{id}. Strict, so sending `word` is refused. Without `programIds` they stay as they are. */
export const vocabEditSchema = z.object({ ...vocabFields, programIds: programIds.optional(), rowVersion }).strict();
export type VocabEdit = z.input<typeof vocabEditSchema>;

/** What a word still lacks before it may be submitted or published. */
export const vocabMissing = (w: { pos: string | null; level: string | null; topic: string | null }): { path: string; message: string }[] =>
  [
    { path: "pos", message: "Chọn từ loại.", missing: !w.pos },
    { path: "level", message: "Chọn cấp độ.", missing: !w.level },
    { path: "topic", message: "Chọn chủ đề.", missing: !w.topic },
  ].flatMap(({ path, message, missing }) => (missing ? [{ path, message }] : []));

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

export type VocabWriteFailure = "not_found" | "stale" | "wrong_status" | "incomplete";
export type VocabBulkResult = { done: string[]; failed: { id: string; reason: VocabWriteFailure }[] };

const TOPIC_NAME_MAX = 40;
const MAX_TOPICS = 200;

export const topicInputSchema = z
  .object({
    key: z.string().regex(/^[a-z]{1,30}$/, "Mã chủ đề gồm 1-30 chữ thường a-z, không dấu."),
    name: z.string().trim().min(1, "Nhập tên chủ đề.").max(TOPIC_NAME_MAX, `Tên tối đa ${TOPIC_NAME_MAX} ký tự.`).refine(hasNoNul, "Tên có ký tự không hợp lệ."),
  })
  .strict();
export type TopicInput = z.infer<typeof topicInputSchema>;

/** PUT /admin/topics replaces the whole list, in this order. */
export const topicsInputSchema = z
  .object({ rowVersion, topics: z.array(topicInputSchema).max(MAX_TOPICS) })
  .strict()
  .superRefine((input, ctx) => {
    const seen = new Set<string>();
    input.topics.forEach(({ key }, index) => {
      if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["topics", index, "key"], message: "Mã chủ đề bị trùng." });
      seen.add(key);
    });
  });
export type TopicsInput = z.infer<typeof topicsInputSchema>;
export type TopicList = { rowVersion: number; topics: (TopicInput & { wordCount: number })[] };

export const VOCAB_IMPORT_MAX_ROWS = 500;

/** POST /admin/vocab/import. Each row is checked on its own, so a bad one does not refuse the file. */
export const vocabImportSchema = z
  .object({
    dryRun: z.boolean(),
    programId: z.string().max(40).regex(/^[a-z0-9-]+$/).nullable().default(null),
    rows: z.array(z.record(z.unknown())).min(1).max(VOCAB_IMPORT_MAX_ROWS),
  })
  .strict();
export type VocabImportAction = "create" | "exists" | "duplicate_in_file" | "invalid";
export type VocabImportRow = { index: number; word: string; action: VocabImportAction; errors: { path: string; message: string }[] };
export type VocabImportResult = { rows: VocabImportRow[]; created: number };

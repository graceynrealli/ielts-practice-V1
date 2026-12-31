import { z } from "zod";
import { placementInputSchema } from "./program";
import { catalogIssues, type CatalogEntry, type ContentIssue } from "./content-rules";

/** Contract of FEAT-028 (lesson import and export) and the pure rules both the API and the web use. */

export const EXPORT_MAX_IDS = 200;

/** Largest request body the admin API and the web proxy accept: one lesson with its JSON envelope. */
export const ADMIN_BODY_MAX_BYTES = 2 * 1024 * 1024;

export const exportSourceSchema = z.enum(["published", "latest"]);
export type ExportSource = z.infer<typeof exportSourceSchema>;

/** Query of `GET /admin/lessons/export`; `ids` arrives as a comma separated string. */
export const exportQuerySchema = z.object({
  ids: z
    .string()
    .transform((value) => [...new Set(value.split(",").map((id) => id.trim()).filter(Boolean))])
    .pipe(z.array(z.string()).min(1).max(EXPORT_MAX_IDS)),
  source: exportSourceSchema,
});
export type ExportQuery = z.infer<typeof exportQuerySchema>;

export const exportResultSchema = z.object({
  lessons: z.array(z.unknown()),
  skipped: z.array(z.object({ id: z.string(), reason: z.enum(["not_found", "never_published"]) })),
});
export type ExportResult = z.infer<typeof exportResultSchema>;

/** `placement` says where a new lesson goes; an existing lesson keeps its places (FEAT-038). */
const contentBody = z.object({ content: z.unknown(), placement: placementInputSchema.optional() }).strict();
const hasContent = (body: { content?: unknown }): boolean => body.content !== undefined;

export const importPreviewRequestSchema = contentBody.refine(hasContent, { message: "content is required" });
export type ImportPreviewRequest = z.infer<typeof importPreviewRequestSchema>;

/** `expectedLatest` is the latest version number the preview reported; null for a new lesson. */
export const importRequestSchema = contentBody
  .extend({ expectedLatest: z.number().int().positive().nullable() })
  .refine(hasContent, { message: "content is required" });

export type ImportRequest = z.infer<typeof importRequestSchema>;

export const importStatusSchema = z.enum(["new", "changed", "identical", "open_draft", "archived", "invalid"]);
export type ImportStatus = z.infer<typeof importStatusSchema>;

const issueSchema = z.object({ path: z.string(), message: z.string() });

const changeSchema = z.object({
  path: z.string(),
  kind: z.enum(["added", "removed", "changed"]),
  before: z.unknown().optional(),
  after: z.unknown().optional(),
});
export type LessonChange = z.infer<typeof changeSchema>;

export const importPreviewSchema = z.object({
  status: importStatusSchema,
  lessonId: z.string().nullable().optional(),
  latestNumber: z.number().int().positive().nullable(),
  errors: z.array(issueSchema),
  warnings: z.array(issueSchema),
  changes: z.array(changeSchema),
});
export type ImportPreview = z.infer<typeof importPreviewSchema>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Own keys only: a file can carry `__proto__` or `constructor`. */
const has = (record: object, key: string): boolean => Object.prototype.hasOwnProperty.call(record, key);

const join = (path: string, key: string | number): string => (path === "" ? String(key) : `${path}.${key}`);

/** What differs between two JSON values, by dotted path. Key order does not matter; lists compare by position. */
export const lessonDiff = (before: unknown, after: unknown, path = ""): LessonChange[] => {
  if (Object.is(before, after)) return [];
  const sameShape = (Array.isArray(before) && Array.isArray(after)) || (isRecord(before) && isRecord(after));
  if (!sameShape) return [{ path, kind: "changed", before, after }];
  const left = before as Record<string, unknown>;
  const right = after as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])];
  return keys.flatMap((key): LessonChange[] => {
    const at = join(path, key);
    if (!has(left, key)) return [{ path: at, kind: "added", after: right[key] }];
    if (!has(right, key)) return [{ path: at, kind: "removed", before: left[key] }];
    return lessonDiff(left[key], right[key], at);
  });
};

/** Fields of the file that the schema dropped, compared with what it parsed (`hnit` typed for `hint`). */
export const unknownFields = (raw: unknown, parsed: unknown, path = ""): ContentIssue[] => {
  if (Array.isArray(raw) && Array.isArray(parsed)) {
    return raw.flatMap((item, i) => unknownFields(item, parsed[i], join(path, i)));
  }
  if (!isRecord(raw) || !isRecord(parsed)) return [];
  return Object.keys(raw).flatMap((key) =>
    has(parsed, key)
      ? unknownFields(raw[key], parsed[key], join(path, key))
      : [{ path: join(path, key), message: `Trường lạ "${key}" sẽ không được lưu` }],
  );
};

/** List fields whose next path segment is a position, and how the editor calls one entry. */
const POSITION_LABEL: Record<string, string> = {
  exercises: "Cấp",
  items: "câu",
  sections: "khối",
  options: "lựa chọn",
  answers: "đáp án",
  alsoAccept: "câu đúng khác",
  alsoWrong: "từ sai khác",
  accepted: "cách gõ",
  words: "từ",
  rows: "hàng",
  headers: "cột",
  tracks: "lộ trình",
};

const FIELD_LABEL: Record<string, string> = {
  id: "mã bài", slug: "slug", title: "tiêu đề", level: "trình độ", order: "thứ tự", version: "phiên bản nội dung",
  tracks: "lộ trình", sections: "nội dung", exercises: "bài tập", items: "các câu", type: "loại", difficulty: "mức độ",
  instruction: "hướng dẫn", prompt: "câu hỏi", options: "lựa chọn", answer: "đáp án", answers: "đáp án chấp nhận",
  answerIndex: "từ đúng", explanation: "giải thích", sentence: "câu", wrongIndex: "từ sai", correction: "từ đúng",
  accepted: "cách gõ được chấp nhận", alsoWrong: "từ sai khác", alsoAccept: "câu đúng khác", words: "các từ",
  modelAnswer: "bản dịch mẫu", hint: "gợi ý", rubric: "tiêu chí", sample: "bài mẫu", audio: "âm thanh",
  body: "nội dung", headers: "tiêu đề cột", rows: "các hàng", en: "câu tiếng Anh", vi: "câu tiếng Việt",
  note: "ghi chú", kind: "kiểu", index: "vị trí từ", word: "từ", ipa: "phiên âm", symbol: "âm",
};

/** A position whose name depends on the list around it: table cells and the words of a pronunciation block. */
const positionName = (parts: readonly string[], i: number): string | undefined => {
  const part = parts[i] ?? "";
  if (part === "items" && parts[0] === "sections") return "từ";
  return has(POSITION_LABEL, part) ? POSITION_LABEL[part] : undefined;
};

const isIndex = (part: string | undefined): part is string => part !== undefined && /^\d+$/.test(part);

/** `exercises.1.items.0.options` as "Cấp 2, câu 1, lựa chọn"; a field this table does not know keeps its name. */
export const issueLabel = (path: string): string => {
  const parts = path.split(".").filter(Boolean);
  const words: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i] ?? "";
    const next = parts[i + 1];
    const position = positionName(parts, i);
    if (position !== undefined && isIndex(next)) {
      words.push(`${position} ${Number(next) + 1}`);
      i++;
      const cell = parts[i + 1];
      if (part === "rows" && isIndex(cell)) {
        words.push(`ô ${Number(cell) + 1}`);
        i++;
      }
    } else {
      words.push((has(FIELD_LABEL, part) ? FIELD_LABEL[part] : undefined) ?? part);
    }
  }
  const [first, ...rest] = words;
  if (first === undefined) return "Cả bài";
  // A raw field name from the file is shown as typed.
  const head = first === parts[0] ? first : first.charAt(0).toUpperCase() + first.slice(1);
  return [head, ...rest].join(", ");
};

/** Clashes between lessons of one file: every lesson involved is marked, not only the later one. */
export const batchIssues = (entries: readonly (CatalogEntry | null)[]): ContentIssue[][] =>
  entries.map((entry, i) => {
    if (!entry) return [];
    const found = entries.flatMap((other, j) => (other && i !== j ? catalogIssues([other, entry]) : []));
    return [...new Map(found.map((issue) => [issue.path, issue])).values()];
  });

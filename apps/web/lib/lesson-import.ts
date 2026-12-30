import { ApiError, batchIssues, issueLabel, type CatalogEntry, type ImportPreview } from "@ielts/shared";
import { Conflict, ValidationFailed } from "./admin-api";
import { MAX_ADMIN_BODY_BYTES } from "./bff";

/** Pure rules of the admin lesson import screen (FEAT-028). */

/** The proxy refuses a larger request body. */
export const IMPORT_MAX_BYTES = MAX_ADMIN_BODY_BYTES;
export const TOO_LARGE_TEXT = "Bài lớn hơn 512 KB.";

export type ParsedFile = { ok: true; lessons: unknown[] } | { ok: false; error: string };

const errorLine = (text: string, message: string): number | null => {
  const line = /line (\d+)/.exec(message)?.[1];
  if (line) return Number(line);
  const position = /position (\d+)/.exec(message)?.[1];
  return position ? text.slice(0, Number(position)).split("\n").length : null;
};

export const parseImportFile = (raw: string): ParsedFile => {
  // Some editors save a byte order mark, which JSON.parse rejects.
  const text = raw.replace(/^\uFEFF/, "");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const line = errorLine(text, error instanceof Error ? error.message : "");
    return { ok: false, error: `File này không phải JSON hợp lệ${line === null ? "" : ` (dòng ${line})`}. Sửa file rồi chọn lại.` };
  }
  const lessons: unknown[] = Array.isArray(value) ? value : [value];
  return lessons.length === 0 ? { ok: false, error: "File không có bài nào." } : { ok: true, lessons };
};

export const tooLarge = (content: unknown): boolean =>
  new TextEncoder().encode(JSON.stringify({ content, expectedLatest: 2 ** 31 })).length > IMPORT_MAX_BYTES;

const catalogEntry = (content: unknown): CatalogEntry | null => {
  if (typeof content !== "object" || content === null) return null;
  const { id, slug, level, order } = content as Partial<Record<keyof CatalogEntry, unknown>>;
  return typeof id === "string" && typeof slug === "string" && typeof level === "string" && typeof order === "number"
    ? { id, slug, level, order }
    : null;
};

/** Adds the clashes between lessons of the file, which the API cannot see one lesson at a time. */
export const withBatchIssues = (lessons: readonly unknown[], previews: readonly (ImportPreview | null)[]): (ImportPreview | null)[] => {
  const clashes = batchIssues(lessons.map(catalogEntry));
  return previews.map((preview, i) => {
    const found = clashes[i] ?? [];
    return preview && found.length > 0 ? { ...preview, status: "invalid", errors: [...preview.errors, ...found], changes: [] } : preview;
  });
};

export const importable = (preview: ImportPreview | null): boolean => preview?.status === "new" || preview?.status === "changed";

const RETRY_WAIT_MS = 10_000;
/** Together longer than the API's one minute rate limit window. */
const RETRIES = 7;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** A large file makes more requests than the API allows per minute: wait instead of failing the lesson. */
export const withRateLimit = async <T>(call: () => Promise<T>, wait: (ms: number) => Promise<void> = sleep): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 429) || attempt >= RETRIES) throw error;
      await wait(RETRY_WAIT_MS);
    }
  }
};

export const failureText = (error: unknown): string => {
  if (error instanceof Conflict) return error.message;
  if (error instanceof ValidationFailed) return error.errors.map((e) => `${issueLabel(e.path)}: ${e.message}`).join("; ");
  if (error instanceof ApiError && error.status === 401) return "Phiên đăng nhập đã hết. Đăng nhập lại rồi thử tiếp.";
  if (error instanceof ApiError) {
    if (error.status === 403) return "Bạn không còn quyền nhập bài.";
    if (error.status === 413) return TOO_LARGE_TEXT;
    if (error.status === 429) return "Gửi quá nhiều yêu cầu. Đợi một phút rồi thử lại.";
    return `Máy chủ báo lỗi (${error.status}). Thử lại sau.`;
  }
  return "Không gửi được. Kiểm tra mạng rồi thử lại.";
};

const MAX_VALUE_LENGTH = 120;

export const shortValue = (value: unknown): string => {
  if (value === undefined) return "";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…` : text;
};

const SAMPLE_LESSON = {
  id: "a1-99-bai-mau",
  slug: "bai-mau",
  title: "Bài mẫu",
  level: "A1",
  order: 99,
  version: 1,
  tracks: ["grammar", "cefr"],
  sections: [{ type: "text", title: "Lý thuyết", body: "Dùng **am** với I." }],
  exercises: [
    {
      type: "choice",
      title: "Chọn đáp án",
      instruction: "Chọn từ đúng.",
      difficulty: "easy",
      items: [{ prompt: "I ___ a student.", options: ["am", "is", "are"], answer: 0, explanation: "I đi với am." }],
    },
  ],
};

export const sampleLessonText = (): string => `${JSON.stringify(SAMPLE_LESSON, null, 2)}\n`;

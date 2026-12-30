import { ApiError, type ExportResult, type ExportSource, type VersionStatus } from "@ielts/shared";

/** Pure rules of the admin lesson export screens (FEAT-028). */

export type ExportedFile = { name: string; text: string };

const LESSON_ID = /^[a-z0-9][a-z0-9-]*$/i;

const localDay = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

/** One lesson is an object named after it, several are a list, the same shapes as `content/lessons` (R1). */
export const exportFile = (lessons: readonly unknown[], today: Date): ExportedFile => {
  const single = lessons.length === 1;
  const id = single ? (lessons[0] as { id?: unknown } | null)?.id : undefined;
  const name = typeof id === "string" && LESSON_ID.test(id) ? id : `bai-hoc-${localDay(today)}`;
  return { name: `${name}.json`, text: `${JSON.stringify(single ? lessons[0] : lessons, null, 2)}\n` };
};

const SKIP_REASON: Record<ExportResult["skipped"][number]["reason"], string> = {
  never_published: "chưa từng xuất bản",
  not_found: "không tìm thấy",
};

export const skippedText = (skipped: ExportResult["skipped"]): string =>
  skipped.length === 0 ? "" : `Không có trong file: ${skipped.map((s) => `${s.id} (${SKIP_REASON[s.reason]})`).join(", ")}.`;

export const neverPublished = (
  lessons: readonly { id: string; publishedNumber: number | null }[],
  chosen: ReadonlySet<string>,
): string[] => lessons.filter((l) => chosen.has(l.id) && l.publishedNumber === null).map((l) => l.id);

type VersionRef = { number: number; status: VersionStatus };

/** The API exports the live or the newest version only; any other version has no download. */
export const editorExportSource = (versions: readonly VersionRef[], current: VersionRef): ExportSource | null => {
  if (current.status === "published") return "published";
  return current.number === Math.max(...versions.map((v) => v.number)) ? "latest" : null;
};

export type Notice = { kind: "ok" | "error"; text: string };

export const downloadedNotice = (fileName: string | null, skipped: ExportResult["skipped"]): Notice => ({
  kind: fileName === null ? "error" : "ok",
  text: `${fileName === null ? "Chưa tải file nào." : `Đã tải ${fileName}.`} ${skippedText(skipped)}`.trim(),
});

export const downloadFailedText = (error: unknown): string =>
  error instanceof ApiError && error.status === 401
    ? "Phiên đăng nhập đã hết. Đăng nhập lại rồi tải tiếp."
    : "Không tải được. Kiểm tra mạng rồi thử lại.";

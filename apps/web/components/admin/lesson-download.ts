import type { ExportSource } from "@ielts/shared";
import { adminApi } from "../../lib/admin-api";
import { downloadText } from "../../lib/download";
import { downloadedNotice, downloadFailedText, exportFile, type Notice } from "../../lib/lesson-transfer";

/** Downloads the lessons as one file and returns the message to show; never throws. */
export const downloadLessons = async (ids: readonly string[], source: ExportSource): Promise<Notice> => {
  try {
    const { lessons, skipped } = await adminApi.exportLessons(ids, source);
    if (lessons.length === 0) return downloadedNotice(null, skipped);
    const file = exportFile(lessons, new Date());
    downloadText(file.name, file.text);
    return downloadedNotice(file.name, skipped);
  } catch (error) {
    return { kind: "error", text: downloadFailedText(error) };
  }
};

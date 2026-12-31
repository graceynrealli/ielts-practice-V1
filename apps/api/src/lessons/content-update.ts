import type { Lesson } from "@ielts/shared";
import type { CmsStore } from "../cms/cms-store";
import { applySourceFields } from "../cms/source-fields";

export type ContentUpdateOptions = {
  /** Report what would change without writing. */
  dryRun?: boolean;
  /** Also replace lessons whose published version was saved by a person in /admin. */
  force?: boolean;
};

export type ContentUpdateResult = {
  /** Lessons that got (or, with dryRun, would get) a new published version from the file. */
  updated: { id: string; from: number; to: number }[];
  /** File version is not newer than the published one. */
  current: string[];
  /** Skipped because a person published the current version in /admin (use force to replace it). */
  edited: string[];
  /** Not in the database, or archived: `seed` adds new lessons, archived ones stay archived. */
  skipped: string[];
};

/** `version` of a stored lesson, 0 when it is missing or malformed. */
const versionOf = (content: unknown): number => {
  if (typeof content !== "object" || content === null) return 0;
  const value = (content as { version?: unknown }).version;
  return typeof value === "number" ? value : 0;
};

/**
 * `content update`: for each lesson file whose `version` is higher than the published version in the database,
 * publishes the file content as a new version (author null). Lessons that a person saved in /admin are left alone
 * unless `force` is set, so nobody's edits are overwritten by accident. Safe to run again: once the database has the
 * file's version, the lesson counts as current.
 */
export const updateFromFiles = async (
  store: CmsStore,
  files: readonly Lesson[],
  options: ContentUpdateOptions = {},
): Promise<ContentUpdateResult> => {
  const result: ContentUpdateResult = { updated: [], current: [], edited: [], skipped: [] };
  for (const file of files) {
    const row = await store.getLesson(file.id);
    if (!row || row.archived || row.publishedNumber === null) {
      result.skipped.push(file.id);
      continue;
    }
    const published = await store.getVersion(file.id, row.publishedNumber);
    const from = versionOf(published?.content);
    if (file.version <= from) {
      result.current.push(file.id);
      continue;
    }
    if (published?.authorId != null && !options.force) {
      result.edited.push(file.id);
      continue;
    }
    if (!options.dryRun) {
      const version = await store.insertVersion({ lessonId: file.id, status: "draft", content: file, authorId: null });
      await store.publishVersion(file.id, version.number, version.rowVersion, new Date());
      // The slug is the lesson's address: a file update does not change it.
      await applySourceFields(store, row, { slug: row.slug, level: file.level, order: file.order, tracks: file.tracks });
    }
    result.updated.push({ id: file.id, from, to: file.version });
  }
  return result;
};

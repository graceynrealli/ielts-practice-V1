import type { CmsStore, LessonRow } from "./cms-store";

export type SourceFields = Pick<LessonRow, "slug" | "level" | "order" | "tracks">;

const sameTracks = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((track) => b.includes(track));

/**
 * After a publish: writes the lesson's `level`, `order` and `tracks` to its row and, only when the content changed one of
 * them, moves its placements. An unchanged value must not undo a placement that was moved since (FEAT-038 R3).
 * The lesson editor still has these fields; this goes when it edits placements instead (FEAT-038 T9).
 */
export const applySourceFields = async (store: CmsStore, row: LessonRow, fields: SourceFields): Promise<void> => {
  const { slug, level, order, tracks } = fields;
  const moved = level !== row.level || order !== row.order || !sameTracks(tracks, row.tracks);
  if (!moved && slug === row.slug) return;
  await store.updateLessonMeta(row.id, { slug, level, order, tracks });
  if (moved) await store.placeLesson(row.id, { level, order, tracks });
};

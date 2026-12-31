import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assignDifficultyByRule, lessonSchema } from "@ielts/shared";
import type { CmsStore } from "../cms/cms-store";
import { placedLesson, placesByLesson } from "./placements";

const isObject = (e: unknown): e is object => typeof e === "object" && e !== null;

/**
 * Legacy lessons saved before FEAT-014 have exercises without `difficulty`; they get it by rule D1
 * (position over the whole list), and an author-assigned difficulty is kept. `filled` is false when
 * nothing was missing (the same object is returned).
 */
export const fillDifficulty = (content: unknown): { content: unknown; filled: boolean } => {
  if (!isObject(content)) return { content, filled: false };
  const record = content as { exercises?: unknown };
  if (!Array.isArray(record.exercises)) return { content, filled: false };
  const items: unknown[] = record.exercises;
  if (!items.some((e) => isObject(e) && !("difficulty" in e))) return { content, filled: false };
  const byRule = assignDifficultyByRule(items.map((e) => (isObject(e) ? e : {})));
  const exercises = items.map((e, i) => (isObject(e) && "difficulty" in e ? e : isObject(e) ? byRule[i] : e));
  return { content: { ...content, exercises }, filled: true };
};

export type MigrateDifficultyResult = {
  /** Lessons that got a new published version with difficulty. */
  migrated: string[];
  /** Lessons whose filled content still does not match the schema; left alone. */
  invalid: string[];
};

/**
 * `content migrate-difficulty`: for each published, non-archived lesson with exercises lacking `difficulty`,
 * writes a new version = old content + rule D1 and publishes it (author null). Safe to run again: lessons
 * that already have it are not touched, so nothing is added the second time.
 */
export const migrateDifficulty = async (store: CmsStore): Promise<MigrateDifficultyResult> => {
  const result: MigrateDifficultyResult = { migrated: [], invalid: [] };
  for (const lesson of await store.listLessons()) {
    if (lesson.archived || lesson.publishedNumber === null) continue;
    const published = await store.getVersion(lesson.id, lesson.publishedNumber);
    if (!published) continue;
    const { content, filled } = fillDifficulty(published.content);
    if (!filled) continue;
    const parsed = lessonSchema.safeParse(content);
    if (!parsed.success) {
      result.invalid.push(lesson.id);
      continue;
    }
    const version = await store.insertVersion({ lessonId: lesson.id, status: "draft", content: parsed.data, authorId: null });
    await store.publishVersion(lesson.id, version.number, version.rowVersion, new Date());
    result.migrated.push(lesson.id);
  }
  return result;
};

/** `content export <dir>`: every published lesson as JSON, with `difficulty` on each exercise (FEAT-013 AC11). Returns the ids written. */
export const exportPublished = async (store: CmsStore, dir: string): Promise<string[]> => {
  mkdirSync(dir, { recursive: true });
  const ids: string[] = [];
  const places = placesByLesson(await store.listPlacements());
  for (const raw of await store.listPublished()) {
    const content = lessonSchema.parse(fillDifficulty(raw).content);
    // A lesson outside the three tabs keeps what its content says.
    const lesson = placedLesson(content, places.get(content.id)) ?? content;
    writeFileSync(join(dir, `${lesson.id}.json`), `${JSON.stringify(lesson, null, 2)}\n`);
    ids.push(lesson.id);
  }
  return ids;
};

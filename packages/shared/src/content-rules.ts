import type { Lesson } from "./lesson";
import { difficultySchema } from "./difficulty";
import { normalizeAnswer } from "./grading";
import { fixTargets } from "./fix-targets";

export interface ContentIssue {
  /** Dotted path into the lesson, e.g. `exercises.2.items.0.options`. */
  path: string;
  message: string;
}

const sortedWords = (sentence: string): string =>
  normalizeAnswer(sentence).split(/\s+/).filter(Boolean).sort().join(" ");

/**
 * Publish gate (AC21): at least one exercise must carry a valid difficulty. Takes loose input so it
 * also works on drafts that predate FEAT-014. Drafts may still be saved without passing this.
 */
export const publishIssues = (lesson: { exercises?: readonly { difficulty?: unknown }[] }): ContentIssue[] =>
  (lesson.exercises ?? []).some((e) => difficultySchema.safeParse(e.difficulty).success)
    ? []
    : [{ path: "exercises", message: "Bài chưa có mức nào có cấp bài tập" }];

/** Rules a schema cannot express; the admin editor and the content tests both run them. */
export const lessonContentIssues = (lesson: Lesson): ContentIssue[] => {
  const issues: ContentIssue[] = publishIssues(lesson);
  lesson.exercises.forEach((exercise, e) => {
    const add = (i: number, field: string, message: string) =>
      issues.push({ path: `exercises.${e}.items.${i}.${field}`, message });
    switch (exercise.type) {
      case "choice":
        exercise.items.forEach((item, i) => {
          const distinct = new Set(item.options.map((o) => o.trim().toLowerCase()));
          if (distinct.size !== item.options.length) add(i, "options", "Hai lựa chọn giống nhau");
        });
        break;
      case "order":
        exercise.items.forEach((item, i) => {
          const bag = sortedWords(item.words.join(" "));
          for (const sentence of [item.answer, ...(item.alsoAccept ?? [])]) {
            if (sortedWords(sentence) !== bag) add(i, "answer", `Câu "${sentence}" không dùng đúng các từ đã cho`);
          }
        });
        break;
      case "fix":
        exercise.items.forEach((item, i) => {
          if (item.remove === true) return;
          const words = item.sentence.trim().split(/\s+/);
          for (const t of fixTargets(item)) {
            if (normalizeAnswer(words[t.index] ?? "") === normalizeAnswer(t.correction)) {
              add(i, "correction", "Đáp án sửa trùng với từ sai");
            }
          }
        });
        break;
      default:
        break;
    }
  });
  return issues;
};

export interface CatalogEntry {
  id: string;
  slug: string;
  level: string;
  order: number;
}

/** Cross-lesson rules: ids, slugs and (level, order) must be unique. */
export const catalogIssues = (entries: readonly CatalogEntry[]): ContentIssue[] => {
  const issues: ContentIssue[] = [];
  const seen = { id: new Set<string>(), slug: new Set<string>(), position: new Set<string>() };
  for (const e of entries) {
    if (seen.id.has(e.id)) issues.push({ path: "id", message: `Mã bài "${e.id}" bị trùng` });
    if (seen.slug.has(e.slug)) issues.push({ path: "slug", message: `Slug "${e.slug}" bị trùng` });
    const position = `${e.level}:${e.order}`;
    if (seen.position.has(position)) issues.push({ path: "order", message: `Thứ tự ${e.order} ở trình độ ${e.level} bị trùng` });
    seen.id.add(e.id);
    seen.slug.add(e.slug);
    seen.position.add(position);
  }
  return issues;
};

import { lessonContentIssues, lessonSchema, type ContentIssue, type Exercise, type Lesson, type Section } from "@ielts/shared";

/** Plain helpers for the admin editor: blank blocks, immutable list edits and live validation. */

export type ExerciseType = Exercise["type"];
export type SectionType = Section["type"];

export const EXERCISE_TYPES: readonly { type: ExerciseType; label: string }[] = [
  { type: "choice", label: "Chọn đáp án" },
  { type: "fill", label: "Điền từ" },
  { type: "fix", label: "Sửa lỗi" },
  { type: "order", label: "Xếp câu" },
  { type: "tap", label: "Chạm từ" },
  { type: "translate", label: "Dịch" },
  { type: "open", label: "Viết tự do" },
];

export const SECTION_TYPES: readonly { type: SectionType; label: string }[] = [
  { type: "text", label: "Văn bản" },
  { type: "table", label: "Bảng" },
  { type: "example", label: "Ví dụ" },
  { type: "tip", label: "Mẹo / cảnh báo" },
];

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const TRACKS = ["grammar", "cefr", "ielts"] as const;

export const blankSection = (type: SectionType): Section => {
  switch (type) {
    case "text": return { type, body: "" };
    case "table": return { type, headers: ["", ""], rows: [["", ""]] };
    case "example": return { type, en: "", vi: "" };
    case "tip": return { type, kind: "tip", body: "" };
  }
};

export type Item<T extends ExerciseType> = Extract<Exercise, { type: T }>["items"][number];

export const blankItem = (type: ExerciseType): Exercise["items"][number] => {
  switch (type) {
    case "choice": return { prompt: "", options: ["", ""], answer: 0, explanation: "" };
    case "fill": return { prompt: "", answers: [""], explanation: "" };
    case "fix": return { sentence: "", wrongIndex: 0, correction: "", explanation: "" };
    case "order": return { prompt: "", words: ["", ""], answer: "", explanation: "" };
    case "tap": return { sentence: "", answerIndex: 0, explanation: "" };
    case "translate": return { prompt: "", answers: [""], modelAnswer: "" };
    case "open": return { prompt: "", rubric: "" };
  }
};

export const blankExercise = (type: ExerciseType): Exercise =>
  ({ type, difficulty: "easy", title: "", instruction: "", items: [blankItem(type)] }) as Exercise;

export const blankLesson = (): Lesson => ({
  id: "", slug: "", title: "", level: "A1", order: 1, version: 1, tracks: ["grammar", "cefr"],
  sections: [blankSection("text")],
  exercises: [blankExercise("choice")],
});

export const replaceAt = <T,>(list: readonly T[], index: number, value: T): T[] =>
  list.map((x, i) => (i === index ? value : x));

export const removeAt = <T,>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

export const move = <T,>(list: readonly T[], index: number, delta: -1 | 1): T[] => {
  const target = index + delta;
  if (target < 0 || target >= list.length) return [...list];
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  if (item === undefined) return copy;
  copy.splice(target, 0, item);
  return copy;
};

/** Changing a level's type starts it again with one blank item of the new type; title, instruction and difficulty stay. */
export const changeExerciseType = (exercise: Exercise, type: ExerciseType): Exercise =>
  type === exercise.type ? exercise : ({ ...blankExercise(type), title: exercise.title, instruction: exercise.instruction, difficulty: exercise.difficulty } as Exercise);

/** Every problem of a draft: schema errors first, then the content rules (only when the schema passes). */
export const draftIssues = (draft: unknown): ContentIssue[] => {
  const parsed = lessonSchema.safeParse(draft);
  if (!parsed.success) return parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
  return lessonContentIssues(parsed.data);
};

/** Issues under a path prefix, e.g. `exercises.2.items.0`. */
export const issuesUnder = (issues: readonly ContentIssue[], prefix: string): ContentIssue[] =>
  issues.filter((i) => i.path === prefix || i.path.startsWith(`${prefix}.`));

export const words = (sentence: string): string[] => sentence.trim().split(/\s+/).filter(Boolean);

/** A copy of `obj` without `key`, for optional fields that must disappear when emptied. */
export const without = <T extends object, K extends keyof T>(obj: T, key: K): Omit<T, K> =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key)) as Omit<T, K>;

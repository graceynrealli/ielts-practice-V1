import {
  assignDifficultyByRule, DIFFICULTIES, DIFFICULTY_LABEL, difficultySchema, lessonContentIssues, lessonSchema,
  type ContentIssue, type Difficulty, type Exercise, type Lesson, type Section,
} from "@ielts/shared";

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
    case "pronunciation": return { type, items: [{ word: "", ipa: "" }] };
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

export const DIFFICULTY_OPTIONS: readonly { value: Difficulty; label: string }[] = DIFFICULTIES.map((value) => ({ value, label: DIFFICULTY_LABEL[value] }));

export interface PrefilledDraft {
  content: unknown;
  /** Indexes of exercises that had no valid difficulty and got one from rule D1; the author must confirm them. */
  prefilled: number[];
}

/**
 * Drafts saved before FEAT-014 have no `difficulty` and would not open. Give each exercise that lacks a valid one
 * the level rule D1 assigns to its position (first third Dễ, middle Vừa, last Khó); exercises that already have one are kept.
 */
export const prefillDifficulty = (content: unknown): PrefilledDraft => {
  if (typeof content !== "object" || content === null || !("exercises" in content) || !Array.isArray(content.exercises)) return { content, prefilled: [] };
  const exercises: unknown[] = content.exercises;
  const byRule = assignDifficultyByRule(exercises.map((e) => (typeof e === "object" && e !== null ? e : {})));
  const prefilled: number[] = [];
  const next = exercises.map((e, i) => {
    if (typeof e !== "object" || e === null) return e;
    if ("difficulty" in e && difficultySchema.safeParse(e.difficulty).success) return e;
    prefilled.push(i);
    return { ...e, difficulty: byRule[i]?.difficulty };
  });
  return prefilled.length === 0 ? { content, prefilled } : { content: { ...content, exercises: next }, prefilled };
};

/** What the author sees when publishing is refused because no exercise carries a level (AC21). */
export const PUBLISH_BLOCKED_TEXT = "Chưa xuất bản được: bài chưa có mức nào có cấp bài tập. Hãy chọn mức Dễ, Vừa hoặc Khó cho ít nhất một cấp.";

export const isPublishBlocked = (errors: readonly { path: string; message: string }[]): boolean =>
  errors.some((e) => e.path === "exercises" || /^exercises\.\d+\.difficulty$/.test(e.path));

export interface DifficultyGroup {
  difficulty: Difficulty;
  /** 1-based level numbers, in lesson order. */
  levels: number[];
  questions: number;
}

/** Levels grouped by difficulty, always Dễ / Vừa / Khó, so the author sees a missing group at once (AC19). */
export const difficultyGroups = (exercises: readonly Exercise[]): DifficultyGroup[] =>
  DIFFICULTIES.map((difficulty) => {
    const picked = exercises.flatMap((e, i) => (e.difficulty === difficulty ? [{ n: i + 1, items: e.items.length }] : []));
    return { difficulty, levels: picked.map((p) => p.n), questions: picked.reduce((sum, p) => sum + p.items, 0) };
  });

/** 1-based numbers of the levels whose difficulty still comes from rule D1 and was not confirmed by the author. */
export const unconfirmedLevels = (flags: readonly boolean[], count: number): number[] =>
  Array.from({ length: count }, (_, i) => i).filter((i) => flags[i] === true).map((i) => i + 1);

/** Blocking message for submitting or publishing while some levels are still unconfirmed; null when there are none. */
export const unconfirmedBlockText = (levels: readonly number[], action: "submit" | "publish"): string | null =>
  levels.length === 0
    ? null
    : `Chưa ${action === "publish" ? "xuất bản" : "gửi duyệt"} được: mức của cấp ${levels.join(", ")} được điền sẵn và chưa xác nhận. Hãy chọn lại mức hoặc bấm "Giữ mức này" ở từng cấp đó. Bạn vẫn có thể bấm Lưu để lưu bản nháp.`;

/** Level cards shown in the admin preview: a difficulty whose levels hold no questions would open an empty practice, so it is hidden. */
export const previewLevels = <T extends { questions: number }>(summary: readonly T[]): T[] => summary.filter((s) => s.questions > 0);

/** Whether the publish button works for an open version: only what was submitted and not edited since. */
export const publishState = (status: "draft" | "in_review", unsaved: boolean): { enabled: boolean; hint: string | null } => {
  if (status === "draft") return { enabled: false, hint: "Cần gửi duyệt trước" };
  if (unsaved) return { enabled: false, hint: "Lưu rồi gửi duyệt lại trước" };
  return { enabled: true, hint: null };
};

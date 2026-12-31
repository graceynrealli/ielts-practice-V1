import { z } from "zod";
import { difficultySchema } from "../difficulty";
import { IPA_PATTERN, levelSchema } from "../lesson";

/** Vocabulary course (FEAT-031): deck -> lesson -> cards. */
export const COURSE_MIN_CARDS = 4;
export const COURSE_MAX_CARDS = 40;
const COURSE_MAX_LESSONS = 200;
const COURSE_MAX_EXAMPLES = 3;

export const coursePosSchema = z.enum([
  "noun", "verb", "adjective", "adverb", "pronoun", "preposition",
  "conjunction", "article", "determiner", "number", "modal", "exclamation", "phrase",
]);
export type CoursePos = z.infer<typeof coursePosSchema>;

export const COURSE_POS_LABELS: Record<CoursePos, string> = {
  noun: "Danh từ",
  verb: "Động từ",
  adjective: "Tính từ",
  adverb: "Trạng từ",
  pronoun: "Đại từ",
  preposition: "Giới từ",
  conjunction: "Liên từ",
  article: "Mạo từ",
  determiner: "Từ hạn định",
  number: "Số từ",
  modal: "Động từ khuyết thiếu",
  exclamation: "Thán từ",
  phrase: "Cụm từ",
};

const line = (max: number) => z.string().trim().min(1).max(max).refine((s) => !s.includes("\u0000"), "Ký tự không hợp lệ");

export const courseCardSchema = z
  .object({
    word: line(40),
    pos: coursePosSchema,
    /** Without the surrounding slashes. */
    ipa: z.string().max(80).regex(IPA_PATTERN, "IPA có ký tự ngoài bộ cho phép (không ghi dấu /)"),
    meaningVi: line(120),
    noteVi: line(400).optional(),
    examples: z.array(z.object({ en: line(200), vi: line(200) }).strict()).min(1).max(COURSE_MAX_EXAMPLES),
  })
  .strict();
export type CourseCard = z.infer<typeof courseCardSchema>;

const slug = z.string().max(60).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Chỉ chữ thường, số và dấu gạch ngang");
const position = z.number().int().min(1).max(999);

export const courseDeckMetaSchema = z.object({ id: slug, level: levelSchema, title: line(80), order: position }).strict();
export type CourseDeckMeta = z.infer<typeof courseDeckMetaSchema>;

/** A deck as a file names it: the level may be left out when the import says where the lessons go (FEAT-038). */
export const courseFileDeckSchema = courseDeckMetaSchema.partial({ level: true });
export type CourseFileDeck = z.infer<typeof courseFileDeckSchema>;
/** A deck as the admin area sees it: decks of programs without CEFR levels have no level. */
export type CourseDeckInfo = Omit<CourseDeckMeta, "level"> & { level: CourseDeckMeta["level"] | null };

export const courseLessonContentSchema = z
  .object({ title: line(80), cards: z.array(courseCardSchema).min(COURSE_MIN_CARDS).max(COURSE_MAX_CARDS) })
  .strict()
  .superRefine((lesson, ctx) => {
    const seen = new Set<string>();
    lesson.cards.forEach((card, index) => {
      // The same spelling is allowed for another part of speech ("book" noun and verb).
      const key = `${card.word.toLowerCase()}|${card.pos}`;
      if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["cards", index, "word"], message: `Trùng thẻ "${card.word}"` });
      seen.add(key);
    });
  });
export type CourseLessonContent = z.infer<typeof courseLessonContentSchema>;

/** One import or export file. */
export const courseFileSchema = z
  .object({
    deck: courseFileDeckSchema,
    lessons: z
      .array(z.object({ order: position, title: line(80), cards: z.array(z.unknown()) }).strict())
      .min(1)
      .max(COURSE_MAX_LESSONS),
  })
  .strict();

export type CourseFileError = { path: string; message: string };
export type CourseFile = { deck: CourseFileDeck; lessons: (CourseLessonContent & { order: number })[] };

export const courseLessonId = (deckId: string, order: number): string => `${deckId}-${order}`;

/** Checks the whole file and reports every problem with its place, such as `lessons.0.cards.3.ipa`. */
export const parseCourseFile = (input: unknown): { file: CourseFile } | { errors: CourseFileError[] } => {
  const errors: CourseFileError[] = [];
  const report = (error: z.ZodError, prefix: (string | number)[]) => {
    for (const issue of error.issues) errors.push({ path: [...prefix, ...issue.path].join("."), message: issue.message });
  };
  const outer = courseFileSchema.safeParse(input);
  if (!outer.success) {
    report(outer.error, []);
    return { errors };
  }
  const orders = new Set<number>();
  const lessons = outer.data.lessons.flatMap(({ order, ...content }, index) => {
    if (orders.has(order)) errors.push({ path: `lessons.${index}.order`, message: `Trùng số bài ${order}` });
    orders.add(order);
    const parsed = courseLessonContentSchema.safeParse(content);
    if (parsed.success) return [{ order, ...parsed.data }];
    report(parsed.error, ["lessons", index]);
    return [];
  });
  return errors.length ? { errors } : { file: { deck: outer.data.deck, lessons } };
};

// ---- Learner API --------------------------------------------------------------------------------

const count = z.number().int().min(0);

export const courseDeckSummarySchema = z.object({
  id: z.string(), level: levelSchema, title: z.string(), order: z.number(), lessonCount: count, cardCount: count,
});
export type CourseDeckSummary = z.infer<typeof courseDeckSummarySchema>;

export const courseDeckSchema = courseDeckSummarySchema.extend({
  lessons: z.array(z.object({ id: z.string(), order: z.number(), title: z.string(), cardCount: count })),
});
export type CourseDeck = z.infer<typeof courseDeckSchema>;

export const courseLessonSchema = z.object({
  id: z.string(),
  deckId: z.string(),
  deckTitle: z.string(),
  order: z.number(),
  title: z.string(),
  /** Changes on every publish; a result for another version is refused. */
  version: z.number().int(),
  cards: z.array(courseCardSchema),
});
export type CourseLesson = z.infer<typeof courseLessonSchema>;

export const courseProgressSchema = z.object({
  lessonId: z.string(),
  cardsDone: z.boolean(),
  passed: z.array(difficultySchema),
  /** Last pass in the lesson (ISO time). Optional: clients and data from before FEAT-033 do not have it. */
  updatedAt: z.string().optional(),
});
export type CourseProgress = z.infer<typeof courseProgressSchema>;

export const courseCardsDoneSchema = z.object({ version: z.number().int() }).strict();

export const courseAnswerSchema = z.union([z.boolean(), z.number().int().min(0).max(10), z.string().max(80), z.null()]);
export type CourseAnswer = z.infer<typeof courseAnswerSchema>;

export const courseQuizSubmitSchema = z
  .object({
    version: z.number().int(),
    difficulty: difficultySchema,
    seed: z.number().int().min(0).max(0xffffffff),
    answers: z.array(courseAnswerSchema).max(COURSE_MAX_CARDS),
  })
  .strict();
export type CourseQuizSubmit = z.infer<typeof courseQuizSubmitSchema>;

export const courseAwardSchema = z.object({ xpAwarded: count, totalXp: count });
export type CourseAward = z.infer<typeof courseAwardSchema>;

export const courseQuizResultSchema = courseAwardSchema.extend({
  score: count, right: count, total: count, passed: z.boolean(),
});
export type CourseQuizResult = z.infer<typeof courseQuizResultSchema>;

// ---- Admin --------------------------------------------------------------------------------------

export const courseLessonStatusSchema = z.enum(["draft", "in_review", "published", "published_with_draft", "hidden"]);
export type CourseLessonStatus = z.infer<typeof courseLessonStatusSchema>;

export const COURSE_STATUS_LABELS: Record<CourseLessonStatus, string> = {
  draft: "Nháp",
  in_review: "Chờ duyệt",
  published: "Đang đăng",
  published_with_draft: "Đang đăng, có bản sửa",
  hidden: "Đã ẩn",
};

export type AdminCourseLessonRow = {
  id: string; order: number; title: string; cardCount: number; status: CourseLessonStatus; rowVersion: number;
  /** Learners see it (a newer draft may be waiting). */
  live: boolean;
};
export type AdminCourseDeck = CourseDeckInfo & { lessons: AdminCourseLessonRow[] };
export type AdminCourseLesson = AdminCourseLessonRow & {
  deckId: string;
  draft: CourseLessonContent | null;
  published: CourseLessonContent | null;
};

/** Where the lessons of an imported file go: the group's deck takes them, whatever deck the file names. */
export const coursePlacementSchema = z
  .object({ programId: z.string().max(60), groupId: z.string().max(120), levelCode: z.string().max(20).nullable() })
  .strict();
export type CoursePlacement = z.infer<typeof coursePlacementSchema>;

export const courseImportSchema = z.object({ file: z.unknown(), dryRun: z.boolean(), placement: coursePlacementSchema.optional() }).strict();
export type CourseImportAction = "create" | "update" | "unchanged";
export type CourseImportResult = {
  deck: CourseDeckInfo;
  lessons: { id: string; title: string; cardCount: number; action: CourseImportAction }[];
};

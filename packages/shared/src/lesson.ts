import { z } from "zod";
import { difficultySchema } from "./difficulty";

/**
 * The author reads these messages in the admin editor, so they are Vietnamese. The map is bound to each schema of this
 * file (zod has no per-file default, and a global one would change every other schema).
 */
const vietnamese: z.ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case "invalid_type":
      if (ctx.data === undefined) return { message: "Chưa có giá trị này" };
      return { message: issue.expected === "integer" ? "Phải là số nguyên" : "Giá trị không đúng kiểu" };
    case "too_small":
      if (issue.type === "string") return { message: "Không được để trống" };
      if (issue.type === "array") return { message: `Cần ít nhất ${issue.minimum} mục` };
      return { message: issue.inclusive ? `Không được nhỏ hơn ${issue.minimum}` : `Phải lớn hơn ${issue.minimum}` };
    case "invalid_enum_value":
      return { message: `Chọn một trong: ${issue.options.join(", ")}` };
    case "invalid_union_discriminator":
      return { message: `Loại phải là một trong: ${issue.options.join(", ")}` };
    case "invalid_string":
      return { message: "Không đúng định dạng" };
    default:
      return { message: "Giá trị không hợp lệ" };
  }
};
const vi = { errorMap: vietnamese };
const string = () => z.string(vi);
const number = () => z.number(vi);
const array = <T extends z.ZodTypeAny>(item: T) => z.array(item, vi);
const object = <T extends z.ZodRawShape>(shape: T) => z.object(shape, vi);
const literal = <T extends string>(value: T) => z.literal(value, vi);

export const levelSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"], vi);
export type Level = z.infer<typeof levelSchema>;

const textSection = object({
  type: literal("text"),
  title: string().min(1).optional(),
  body: string().min(1),
});

// Row width is checked in lessonSchema: zod cannot put a refined object in a discriminated union.
const tableSection = object({
  type: literal("table"),
  title: string().min(1).optional(),
  headers: array(string()).min(1),
  rows: array(array(string())).min(1),
});

const exampleSection = object({
  type: literal("example"),
  en: string().min(1),
  vi: string().min(1),
  note: string().optional(),
});

const tipSection = object({
  type: literal("tip"),
  kind: z.enum(["tip", "warning"], vi),
  title: string().min(1).optional(),
  body: string().min(1),
});

/**
 * Characters allowed in a transcription (American English, dictionary convention): plain letters for the
 * sounds written like their letter, the IPA letters below, stress marks, length mark, syllable dot,
 * and spaces between words. Written without the surrounding slashes.
 */
export const IPA_PATTERN = /^[a-z\u0251\u00E6\u025B\u0259\u025A\u025D\u026A\u0254\u028A\u028C\u0283\u0292\u03B8\u00F0\u014B\u0261\u0279\u027E\u0294\u02C8\u02CC\u02D0.() ]+$/;

/** Id of an audio file, such as `ipa/think`; the file is `/audio/<id>.mp3`. */
export const audioIdSchema = string().regex(/^ipa\/[a-z0-9]+(-[a-z0-9]+)*$/, "Mã âm thanh phải có dạng ipa/tu");

const pronunciationEntry = object({
  /** The sound this word shows, such as `θ`; omitted for a plain word list. */
  symbol: string().regex(IPA_PATTERN).optional(),
  word: string().min(1),
  ipa: string().regex(IPA_PATTERN, "Phiên âm có ký tự ngoài bộ IPA cho phép"),
  audio: audioIdSchema.optional(),
  /** Vietnamese hint, such as how the sound compares with a Vietnamese one. */
  note: string().min(1).optional(),
});
export type PronunciationEntry = z.infer<typeof pronunciationEntry>;

const pronunciationSection = object({
  type: literal("pronunciation"),
  title: string().min(1).optional(),
  items: array(pronunciationEntry).min(1),
});

export const sectionSchema = z.discriminatedUnion("type", [
  textSection,
  tableSection,
  exampleSection,
  tipSection,
  pronunciationSection,
], vi);
export type Section = z.infer<typeof sectionSchema>;

const explanation = string().min(1);

export const choiceItemSchema = object({
  prompt: string().min(1),
  options: array(string().min(1)).min(2),
  answer: number().int().nonnegative(),
  /** Optional sound the learner listens to before answering. Does not change grading. */
  audio: audioIdSchema.optional(),
  explanation,
})
  .refine((i) => i.answer < i.options.length, { message: "Đáp án đúng phải là một trong các lựa chọn" });

export const fillItemSchema = object({
  prompt: string().min(1),
  answers: array(string().min(1)).min(1),
  explanation,
});

/** True when `index` points at a space-separated token of `sentence` that contains a letter or digit. */
const pointsAtWord = (sentence: string, index: number): boolean =>
  /[\p{L}\p{N}]/u.test(sentence.trim().split(/\s+/)[index] ?? "");

/** Another plausible wrong word of a `fix` sentence, with the answer expected when the learner taps it. */
export const fixAlternativeSchema = object({
  index: number().int().nonnegative(),
  correction: string().min(1),
  /** Accepted typed answers; defaults to `[correction]`. Ignored when the item has `remove: true`. */
  accepted: array(string().min(1)).min(1).optional(),
});

export const fixItemSchema = object({
  sentence: string().min(1),
  wrongIndex: number().int().nonnegative(),
  /** Other words that are also acceptable to tap (a sentence can have two plausible wrong words). */
  alsoWrong: array(fixAlternativeSchema).min(1).optional(),
  /** Shown to the learner; when `remove` is true it is display-only (nothing is typed). */
  correction: string().min(1),
  /** true: the learner only taps the wrong word, no text box. */
  remove: z.boolean(vi).optional(),
  /** Accepted typed answers; defaults to `[correction]`. */
  accepted: array(string().min(1)).min(1).optional(),
  explanation,
  hint: string().optional(),
})
  .refine((i) => pointsAtWord(i.sentence, i.wrongIndex), {
    message: "Từ sai phải là một từ trong câu, không phải dấu câu",
  })
  .superRefine((item, ctx) => {
    const seen = new Set<number>([item.wrongIndex]);
    (item.alsoWrong ?? []).forEach((alt, i) => {
      const path = ["alsoWrong", i, "index"];
      if (!pointsAtWord(item.sentence, alt.index)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message: "Từ sai khác phải là một từ trong câu" });
      }
      if (seen.has(alt.index)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message: "Từ sai khác bị trùng với từ sai đã chọn" });
      }
      seen.add(alt.index);
    });
  });

/** Tap the right word of `sentence` (space-separated tokens). */
export const tapItemSchema = object({
  sentence: string().min(1),
  answerIndex: number().int().nonnegative(),
  /** Optional sound the learner listens to before answering. Does not change grading. */
  audio: audioIdSchema.optional(),
  explanation,
})
  .refine((i) => pointsAtWord(i.sentence, i.answerIndex), {
    message: "Từ đúng phải là một từ trong câu, không phải dấu câu",
  });

export const orderItemSchema = object({
  prompt: string().min(1),
  words: array(string().min(1)).min(2),
  /** Canonical sentence, used for display. */
  answer: string().min(1),
  /** Other correct sentences. */
  alsoAccept: array(string().min(1)).optional(),
  explanation,
});

export const translateItemSchema = object({
  prompt: string().min(1),
  answers: array(string().min(1)).min(1),
  hint: string().optional(),
  modelAnswer: string().min(1),
});

/** Free-answer IELTS-style question; `rubric` tells the grader what to look for. */
export const openItemSchema = object({
  prompt: string().min(1),
  rubric: string().min(1),
  sample: string().optional(),
});

const level = <T extends string, I extends z.ZodTypeAny>(type: T, item: I) =>
  object({
    type: literal(type),
    difficulty: z.enum(difficultySchema.options, vi),
    title: string().min(1),
    instruction: string().min(1),
    items: array(item).min(1),
  });

export const exerciseSchema = z.discriminatedUnion("type", [
  level("choice", choiceItemSchema),
  level("fill", fillItemSchema),
  level("fix", fixItemSchema),
  level("order", orderItemSchema),
  level("tap", tapItemSchema),
  level("translate", translateItemSchema),
  level("open", openItemSchema),
], vi);
export type Exercise = z.infer<typeof exerciseSchema>;

// Same values as `trackSchema` in index.ts (a test keeps them in sync). Not imported from there:
// index.ts re-exports this file, so importing it back would be a circular runtime import.
export const lessonTrackSchema = z.enum(["ielts", "cefr", "grammar"], vi);

export const lessonSchema = object({
  id: string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Mã bài chỉ gồm chữ thường không dấu, số và dấu gạch nối"),
  slug: string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: string().min(1),
  level: levelSchema,
  order: number().int().positive(),
  version: number().int().positive(),
  tracks: array(lessonTrackSchema).min(1).default(["grammar", "cefr"]),
  sections: array(sectionSchema).min(1),
  exercises: array(exerciseSchema).min(1),
})
  .superRefine((lesson, ctx) => {
    lesson.sections.forEach((section, index) => {
      if (section.type !== "table") return;
      if (section.rows.every((row) => row.length === section.headers.length)) return;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sections", index, "rows"],
        message: "Mỗi hàng của bảng phải có số ô bằng số cột",
      });
    });
  });
export type Lesson = z.infer<typeof lessonSchema>;

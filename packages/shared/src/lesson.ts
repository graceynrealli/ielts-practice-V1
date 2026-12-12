import { z } from "zod";
import { difficultySchema } from "./difficulty";

export const levelSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
export type Level = z.infer<typeof levelSchema>;

const textSection = z.object({
  type: z.literal("text"),
  title: z.string().min(1).optional(),
  body: z.string().min(1),
});

// Row width is checked in lessonSchema: zod cannot put a refined object in a discriminated union.
const tableSection = z.object({
  type: z.literal("table"),
  title: z.string().min(1).optional(),
  headers: z.array(z.string()).min(1),
  rows: z.array(z.array(z.string())).min(1),
});

const exampleSection = z.object({
  type: z.literal("example"),
  en: z.string().min(1),
  vi: z.string().min(1),
  note: z.string().optional(),
});

const tipSection = z.object({
  type: z.literal("tip"),
  kind: z.enum(["tip", "warning"]),
  title: z.string().min(1).optional(),
  body: z.string().min(1),
});

export const sectionSchema = z.discriminatedUnion("type", [
  textSection,
  tableSection,
  exampleSection,
  tipSection,
]);
export type Section = z.infer<typeof sectionSchema>;

const explanation = z.string().min(1);

export const choiceItemSchema = z
  .object({
    prompt: z.string().min(1),
    options: z.array(z.string().min(1)).min(2),
    answer: z.number().int().nonnegative(),
    explanation,
  })
  .refine((i) => i.answer < i.options.length, { message: "answer must index into options" });

export const fillItemSchema = z.object({
  prompt: z.string().min(1),
  answers: z.array(z.string().min(1)).min(1),
  explanation,
});

/** True when `index` points at a space-separated token of `sentence` that contains a letter or digit. */
const pointsAtWord = (sentence: string, index: number): boolean =>
  /[\p{L}\p{N}]/u.test(sentence.trim().split(/\s+/)[index] ?? "");

/** Another plausible wrong word of a `fix` sentence, with the answer expected when the learner taps it. */
export const fixAlternativeSchema = z.object({
  index: z.number().int().nonnegative(),
  correction: z.string().min(1),
  /** Accepted typed answers; defaults to `[correction]`. Ignored when the item has `remove: true`. */
  accepted: z.array(z.string().min(1)).min(1).optional(),
});

export const fixItemSchema = z
  .object({
    sentence: z.string().min(1),
    wrongIndex: z.number().int().nonnegative(),
    /** Other words that are also acceptable to tap (a sentence can have two plausible wrong words). */
    alsoWrong: z.array(fixAlternativeSchema).min(1).optional(),
    /** Shown to the learner; when `remove` is true it is display-only (nothing is typed). */
    correction: z.string().min(1),
    /** true: the learner only taps the wrong word, no text box. */
    remove: z.boolean().optional(),
    /** Accepted typed answers; defaults to `[correction]`. */
    accepted: z.array(z.string().min(1)).min(1).optional(),
    explanation,
    hint: z.string().optional(),
  })
  .refine((i) => pointsAtWord(i.sentence, i.wrongIndex), {
    message: "wrongIndex must point at a word of the sentence, not punctuation",
  })
  .superRefine((item, ctx) => {
    const seen = new Set<number>([item.wrongIndex]);
    (item.alsoWrong ?? []).forEach((alt, i) => {
      const path = ["alsoWrong", i, "index"];
      if (!pointsAtWord(item.sentence, alt.index)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message: "alsoWrong index must point at a word of the sentence" });
      }
      if (seen.has(alt.index)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message: "alsoWrong index repeats another wrong index" });
      }
      seen.add(alt.index);
    });
  });

/** Tap the right word of `sentence` (space-separated tokens). */
export const tapItemSchema = z
  .object({
    sentence: z.string().min(1),
    answerIndex: z.number().int().nonnegative(),
    explanation,
  })
  .refine((i) => pointsAtWord(i.sentence, i.answerIndex), {
    message: "answerIndex must point at a word of the sentence, not punctuation or outside it",
  });

export const orderItemSchema = z.object({
  prompt: z.string().min(1),
  words: z.array(z.string().min(1)).min(2),
  /** Canonical sentence, used for display. */
  answer: z.string().min(1),
  /** Other correct sentences. */
  alsoAccept: z.array(z.string().min(1)).optional(),
  explanation,
});

export const translateItemSchema = z.object({
  prompt: z.string().min(1),
  answers: z.array(z.string().min(1)).min(1),
  hint: z.string().optional(),
  modelAnswer: z.string().min(1),
});

/** Free-answer IELTS-style question; `rubric` tells the grader what to look for. */
export const openItemSchema = z.object({
  prompt: z.string().min(1),
  rubric: z.string().min(1),
  sample: z.string().optional(),
});

const level = <T extends string, I extends z.ZodTypeAny>(type: T, item: I) =>
  z.object({
    type: z.literal(type),
    difficulty: difficultySchema,
    title: z.string().min(1),
    instruction: z.string().min(1),
    items: z.array(item).min(1),
  });

export const exerciseSchema = z.discriminatedUnion("type", [
  level("choice", choiceItemSchema),
  level("fill", fillItemSchema),
  level("fix", fixItemSchema),
  level("order", orderItemSchema),
  level("tap", tapItemSchema),
  level("translate", translateItemSchema),
  level("open", openItemSchema),
]);
export type Exercise = z.infer<typeof exerciseSchema>;

// Same values as `trackSchema` in index.ts (a test keeps them in sync). Not imported from there:
// index.ts re-exports this file, so importing it back would be a circular runtime import.
const lessonTrackSchema = z.enum(["ielts", "cefr", "grammar"]);

export const lessonSchema = z
  .object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be lowercase kebab-case"),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().min(1),
  level: levelSchema,
  order: z.number().int().positive(),
  version: z.number().int().positive(),
  tracks: z.array(lessonTrackSchema).min(1).default(["grammar", "cefr"]),
  sections: z.array(sectionSchema).min(1),
  exercises: z.array(exerciseSchema).min(1),
})
  .superRefine((lesson, ctx) => {
    lesson.sections.forEach((section, index) => {
      if (section.type !== "table") return;
      if (section.rows.every((row) => row.length === section.headers.length)) return;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sections", index, "rows"],
        message: "Every table row must have as many cells as headers",
      });
    });
  });
export type Lesson = z.infer<typeof lessonSchema>;

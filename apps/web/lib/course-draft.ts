import {
  COURSE_MIN_CARDS,
  courseDeckMetaSchema,
  courseLessonContentSchema,
  type ContentIssue,
  type CourseDeckMeta,
  type CourseLessonContent,
  type CoursePos,
  type Level,
} from "@ielts/shared";

// The web app does not depend on zod itself, so the issue type comes from the schema.
type SchemaIssue = NonNullable<ReturnType<typeof courseDeckMetaSchema.safeParse>["error"]>["issues"][number];

/** What the hand-entry form holds: every field is there, also the optional note. */
export type CardDraft = { word: string; pos: CoursePos; ipa: string; meaningVi: string; noteVi: string; examples: { en: string; vi: string }[] };
export type LessonDraft = { title: string; cards: CardDraft[] };

export const emptyExample = () => ({ en: "", vi: "" });
export const emptyCard = (): CardDraft => ({ word: "", pos: "noun", ipa: "", meaningVi: "", noteVi: "", examples: [emptyExample()] });
export const emptyLessonDraft = (): LessonDraft => ({ title: "", cards: Array.from({ length: COURSE_MIN_CARDS }, emptyCard) });

export const draftFromContent = ({ title, cards }: CourseLessonContent): LessonDraft => ({
  title,
  cards: cards.map((card) => ({ ...card, noteVi: card.noteVi ?? "", examples: card.examples.map((e) => ({ ...e })) })),
});

/** The schema words its own rules in Vietnamese; the built-in zod messages are English. */
const message = (issue: SchemaIssue): string => {
  if (issue.code === "too_small") {
    if (issue.type === "string") return EMPTY;
    if (issue.type === "array") return `Cần ít nhất ${issue.minimum} ${issue.path.at(-1) === "cards" ? "thẻ" : "ví dụ"}`;
    return `Phải từ ${issue.minimum} trở lên`;
  }
  if (issue.code === "too_big") {
    if (issue.type === "string") return `Tối đa ${issue.maximum} ký tự`;
    if (issue.type === "array") return `Tối đa ${issue.maximum} ${issue.path.at(-1) === "cards" ? "thẻ" : "ví dụ"}`;
    return `Không quá ${issue.maximum}`;
  }
  if (issue.code === "invalid_type") return issue.expected === "integer" ? "Phải là số nguyên" : "Giá trị không hợp lệ";
  return issue.message;
};

const toIssues = (issues: readonly SchemaIssue[], prefix = ""): ContentIssue[] =>
  issues.map((issue) => ({ path: `${prefix}${issue.path.join(".")}`, message: message(issue) }));

const EMPTY = "Không được để trống";

/** An empty field is only empty: the other rules (IPA signs, repeated card) would add noise. */
const fieldIssues = (issues: ContentIssue[], draft: LessonDraft): ContentIssue[] => {
  const blank = new Set(draft.cards.flatMap((card, i) => [
    ...(card.word.trim() ? [] : [`cards.${i}.word`]),
    ...(card.ipa.trim() ? [] : [`cards.${i}.ipa`]),
  ]));
  return [
    ...issues.filter((issue) => !blank.has(issue.path)),
    ...[...blank].map((path) => ({ path, message: EMPTY })),
  ];
};

export const parseDraft = (draft: LessonDraft): { content: CourseLessonContent } | { issues: ContentIssue[] } => {
  const parsed = courseLessonContentSchema.safeParse({
    title: draft.title,
    cards: draft.cards.map(({ noteVi, ipa, ...card }) => ({
      ...card,
      // People often paste IPA with the slashes it is printed with.
      ipa: ipa.trim().replace(/^\/+|\/+$/g, "").trim(),
      ...(noteVi.trim() ? { noteVi } : {}),
    })),
  });
  if (!parsed.success) return { issues: fieldIssues(toIssues(parsed.error.issues), draft) };
  return { content: parsed.data };
};

export const suggestDeckId = (level: Level, title: string): string => {
  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-");
  return `cefr-${level.toLowerCase()}-${slug}`.slice(0, 60).replace(/-+$/, "");
};

/** Whether the id is free is only known to the server: see `createDeck`. */
export const deckIssues = (deck: CourseDeckMeta): ContentIssue[] => {
  const parsed = courseDeckMetaSchema.safeParse(deck);
  return parsed.success ? [] : toIssues(parsed.error.issues, "deck.");
};

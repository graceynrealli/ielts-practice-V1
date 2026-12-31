import { courseLessonId, type AdminCourseDeck, type AdminCourseLesson, type CourseFileDeck, type CourseLessonContent, type CoursePlacement } from "@ielts/shared";
import type { adminApi } from "./admin-api";

/**
 * Hand entry saves through the import endpoint, which writes only the lessons it is sent.
 * That endpoint overwrites without asking, so the list is read again right before each save.
 */
export type CourseSaveApi = Pick<typeof adminApi, "courseDecks" | "courseLesson" | "courseImport">;

/** A save that was not sent; the message is for the admin. */
export class SaveRefused extends Error {}

/** A deck without a level is named without one. */
const metaOf = ({ id, level, title, order }: AdminCourseDeck): CourseFileDeck => ({ id, title, order, ...(level ? { level } : {}) });

const findDeck = async (api: CourseSaveApi, deckId: string): Promise<AdminCourseDeck> => {
  const deck = (await api.courseDecks()).find((d) => d.id === deckId);
  if (!deck) throw new SaveRefused("Không còn bộ này.");
  return deck;
};

/** Key order changes on the way through the database, so keys are sorted before comparing. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v,
  );

const holds = (lesson: AdminCourseLesson, content: CourseLessonContent): boolean => canonical(lesson.draft ?? lesson.published) === canonical(content);

/**
 * True when the lesson in that place already is what is being saved: the write went through and only its
 * answer was lost. Writing again would add a second copy, or blame the change on someone else.
 */
const alreadySaved = async (api: CourseSaveApi, row: AdminCourseDeck["lessons"][number], content: CourseLessonContent): Promise<boolean> =>
  row.title === content.title && row.cardCount === content.cards.length && holds(await api.courseLesson(row.id), content);

const write = (api: CourseSaveApi, deck: CourseFileDeck, order: number, content: CourseLessonContent) =>
  api.courseImport({ deck, lessons: [{ order, ...content }] }, false);

export const createDeck = async (api: CourseSaveApi, deck: CourseFileDeck, content: CourseLessonContent): Promise<string> => {
  const taken = (await api.courseDecks()).find((d) => d.id === deck.id);
  if (taken) {
    const [first, ...rest] = taken.lessons;
    if (first && rest.length === 0 && taken.title === deck.title && (await alreadySaved(api, first, content))) return first.id;
    throw new SaveRefused("Mã bộ này đã có, hãy chọn mã khác.");
  }
  await write(api, deck, 1, content);
  return courseLessonId(deck.id, 1);
};

export const addLesson = async (api: CourseSaveApi, deckId: string, content: CourseLessonContent): Promise<string> => {
  const deck = await findDeck(api, deckId);
  const order = Math.max(0, ...deck.lessons.map((l) => l.order)) + 1;
  const last = deck.lessons.find((l) => l.order === order - 1);
  if (last && (await alreadySaved(api, last, content))) return last.id;
  await write(api, metaOf(deck), order, content);
  return courseLessonId(deckId, order);
};

export const updateLesson = async (api: CourseSaveApi, loaded: AdminCourseLesson, content: CourseLessonContent): Promise<AdminCourseLesson> => {
  const latest = await api.courseLesson(loaded.id);
  if (latest.rowVersion !== loaded.rowVersion) {
    if (holds(latest, content)) return latest;
    throw new SaveRefused("Bài này vừa được người khác sửa. Hãy chép lại phần vừa gõ rồi tải lại trang.");
  }
  await write(api, metaOf(await findDeck(api, loaded.deckId)), loaded.order, content);
  return api.courseLesson(loaded.id);
};

/**
 * A new card lesson placed in a group of a program: the server picks the group's deck (making one for the
 * first lesson), so a dry run asks which deck that is before the lesson gets its number.
 */
const PROBE_ORDER = 999;

export const addPlacedLesson = async (api: CourseSaveApi, placement: CoursePlacement, content: CourseLessonContent): Promise<string> => {
  const unnamed = { id: "moi", title: content.title, order: 1 };
  // A number no deck uses, so asking for the name is not read as overwriting a lesson.
  const { deck } = await api.courseImport({ deck: unnamed, lessons: [{ order: PROBE_ORDER, ...content }] }, true, placement);
  const existing = (await api.courseDecks()).find((d) => d.id === deck.id);
  const order = Math.max(0, ...(existing?.lessons.map((l) => l.order) ?? [])) + 1;
  const last = existing?.lessons.find((l) => l.order === order - 1);
  if (last && (await alreadySaved(api, last, content))) return last.id;
  const meta: CourseFileDeck = { id: deck.id, title: deck.title, order: deck.order, ...(deck.level ? { level: deck.level } : {}) };
  await api.courseImport({ deck: meta, lessons: [{ order, ...content }] }, false, placement);
  return courseLessonId(deck.id, order);
};

import { courseLessonId, type AdminCourseDeck, type AdminCourseLesson, type CourseDeckMeta, type CourseLessonContent } from "@ielts/shared";
import type { adminApi } from "./admin-api";

/**
 * Hand entry saves through the import endpoint, which writes only the lessons it is sent.
 * That endpoint overwrites without asking, so the list is read again right before each save.
 */
export type CourseSaveApi = Pick<typeof adminApi, "courseDecks" | "courseLesson" | "courseImport">;

/** A save that was not sent; the message is for the admin. */
export class SaveRefused extends Error {}

const metaOf = ({ id, level, title, order }: AdminCourseDeck): CourseDeckMeta => ({ id, level, title, order });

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

const write = (api: CourseSaveApi, deck: CourseDeckMeta, order: number, content: CourseLessonContent) =>
  api.courseImport({ deck, lessons: [{ order, ...content }] }, false);

export const createDeck = async (api: CourseSaveApi, deck: CourseDeckMeta, content: CourseLessonContent): Promise<string> => {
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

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

const write = (api: CourseSaveApi, deck: CourseDeckMeta, order: number, content: CourseLessonContent) =>
  api.courseImport({ deck, lessons: [{ order, ...content }] }, false);

export const createDeck = async (api: CourseSaveApi, deck: CourseDeckMeta, content: CourseLessonContent): Promise<string> => {
  if ((await api.courseDecks()).some((d) => d.id === deck.id)) throw new SaveRefused("Mã bộ này đã có, hãy chọn mã khác.");
  await write(api, deck, 1, content);
  return courseLessonId(deck.id, 1);
};

export const addLesson = async (api: CourseSaveApi, deckId: string, content: CourseLessonContent): Promise<string> => {
  const deck = await findDeck(api, deckId);
  const order = Math.max(0, ...deck.lessons.map((l) => l.order)) + 1;
  await write(api, metaOf(deck), order, content);
  return courseLessonId(deckId, order);
};

export const updateLesson = async (api: CourseSaveApi, loaded: AdminCourseLesson, content: CourseLessonContent): Promise<AdminCourseLesson> => {
  const latest = await api.courseLesson(loaded.id);
  if (latest.rowVersion !== loaded.rowVersion) {
    throw new SaveRefused("Bài này vừa được người khác sửa. Hãy chép lại phần vừa gõ rồi tải lại trang.");
  }
  await write(api, metaOf(await findDeck(api, loaded.deckId)), loaded.order, content);
  return api.courseLesson(loaded.id);
};

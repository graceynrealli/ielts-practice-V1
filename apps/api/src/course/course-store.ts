import type { CourseDeckInfo, CourseLessonContent } from "@ielts/shared";

export type CourseRow = {
  id: string;
  deckId: string;
  order: number;
  draftTitle: string | null;
  draftCards: number | null;
  publishedTitle: string | null;
  publishedCards: number | null;
  hidden: boolean;
  inReview: boolean;
  version: number;
  rowVersion: number;
};
export type CourseRowFull = CourseRow & { draft: CourseLessonContent | null; published: CourseLessonContent | null };
export type CourseDeckRows = CourseDeckInfo & { lessons: CourseRow[] };
export type CourseDraft = { id: string; order: number; content: CourseLessonContent };
export type CourseMove = "publish" | "hide" | "submit";

export type CourseStore = {
  /** Decks by level order then `order`, lessons by `order`. No card contents. */
  listDecks(): Promise<CourseDeckRows[]>;
  getDeck(deckId: string): Promise<CourseDeckRows | null>;
  getLesson(id: string): Promise<CourseRowFull | null>;
  /**
   * Creates the deck if new (`updateMeta` also rewrites an existing one) and stores each lesson as a draft,
   * with one audit row. All or nothing.
   */
  saveDrafts(deck: CourseDeckInfo, updateMeta: boolean, lessons: readonly CourseDraft[], actorId: string): Promise<void>;
  /**
   * Submit: the draft waits for review; a later save takes it back to draft.
   * Publish: the draft (if any) becomes the published content and the lesson is shown. Hide: not shown any more.
   * Records an audit row. null when the row version no longer matches.
   */
  change(id: string, rowVersion: number, move: CourseMove, actorId: string): Promise<CourseRow | null>;
};

export const COURSE_STORE = Symbol("COURSE_STORE");

export const courseAudit = (action: "course.import" | "course.publish" | "course.hide" | "course.submit", actorId: string, entityId: string, detail: object) => ({
  actorId, action, entity: "course", entityId, detail,
});

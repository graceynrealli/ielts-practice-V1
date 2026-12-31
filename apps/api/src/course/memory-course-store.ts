import type { CourseDeckInfo } from "@ielts/shared";
import type { CourseDeckRows, CourseDraft, CourseMove, CourseRow, CourseRowFull, CourseStore } from "./course-store";

const toRow = (r: CourseRowFull): CourseRow => ({
  id: r.id, deckId: r.deckId, order: r.order, draftTitle: r.draftTitle, draftCards: r.draftCards,
  publishedTitle: r.publishedTitle, publishedCards: r.publishedCards, hidden: r.hidden, inReview: r.inReview, version: r.version, rowVersion: r.rowVersion,
});

/** In-memory CourseStore for tests. */
export class MemoryCourseStore implements CourseStore {
  private readonly decks = new Map<string, CourseDeckInfo>();
  private readonly lessons = new Map<string, CourseRowFull>();

  async listDecks(): Promise<CourseDeckRows[]> {
    return [...this.decks.values()]
      .sort((a, b) => (a.level ?? "Z").localeCompare(b.level ?? "Z") || a.order - b.order)
      .map((deck) => this.withLessons(deck));
  }

  async getDeck(deckId: string): Promise<CourseDeckRows | null> {
    const deck = this.decks.get(deckId);
    return deck ? this.withLessons(deck) : null;
  }

  async getLesson(id: string): Promise<CourseRowFull | null> {
    const found = this.lessons.get(id);
    return found ? { ...found } : null;
  }

  async saveDrafts(deck: CourseDeckInfo, updateMeta: boolean, lessons: readonly CourseDraft[]): Promise<void> {
    if (updateMeta || !this.decks.has(deck.id)) this.decks.set(deck.id, { ...deck });
    for (const { id, order, content } of lessons) {
      const old = this.lessons.get(id);
      this.lessons.set(id, {
        ...(old ?? { id, deckId: deck.id, order, published: null, publishedTitle: null, publishedCards: null, hidden: false, version: 0, rowVersion: 0 }),
        inReview: false,
        draft: content,
        draftTitle: content.title,
        draftCards: content.cards.length,
        rowVersion: (old?.rowVersion ?? 0) + 1,
      });
    }
  }

  async change(id: string, rowVersion: number, move: CourseMove): Promise<CourseRow | null> {
    const found = this.lessons.get(id);
    if (!found || found.rowVersion !== rowVersion) return null;
    const published =
      move === "publish" && found.draft
        ? { published: found.draft, publishedTitle: found.draftTitle, publishedCards: found.draftCards, draft: null, draftTitle: null, draftCards: null, version: found.version + 1 }
        : {};
    const next =
      move === "submit"
        ? { ...found, inReview: true, rowVersion: rowVersion + 1 }
        : { ...found, ...published, inReview: move === "publish" ? false : found.inReview, hidden: move === "hide", rowVersion: rowVersion + 1 };
    this.lessons.set(id, next);
    return toRow(next);
  }

  private withLessons(deck: CourseDeckInfo): CourseDeckRows {
    const lessons = [...this.lessons.values()].filter((l) => l.deckId === deck.id).sort((a, b) => a.order - b.order).map(toRow);
    return { ...deck, lessons };
  }
}

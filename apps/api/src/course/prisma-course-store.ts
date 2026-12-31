import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { Prisma, PrismaClient, type CourseDeck as DeckRecord, type CourseLesson as LessonRecord } from "@prisma/client";
import { courseLessonContentSchema, levelSchema, type CourseDeckInfo, type CourseLessonContent } from "@ielts/shared";
import { courseAudit, type CourseDeckRows, type CourseDraft, type CourseMove, type CourseRow, type CourseRowFull, type CourseStore } from "./course-store";

const IMPORT_TIMEOUT_MS = 60_000;

const rowSelect = {
  id: true, deckId: true, order: true, draftTitle: true, draftCards: true, publishedTitle: true,
  publishedCards: true, hidden: true, reviewStatus: true, version: true, rowVersion: true,
} satisfies Prisma.CourseLessonSelect;

const content = (value: Prisma.JsonValue): CourseLessonContent | null => (value === null ? null : courseLessonContentSchema.parse(value));

const toListRow = (r: Omit<LessonRecord, "draft" | "published" | "updatedAt">): CourseRow => ({
  id: r.id, deckId: r.deckId, order: r.order, draftTitle: r.draftTitle, draftCards: r.draftCards,
  publishedTitle: r.publishedTitle, publishedCards: r.publishedCards, hidden: r.hidden, inReview: r.reviewStatus !== null,
  version: r.version, rowVersion: r.rowVersion,
});

type RowRecord = Prisma.CourseLessonGetPayload<{ select: typeof rowSelect }>;

const toDeck = ({ lessons, level, ...deck }: DeckRecord & { lessons: RowRecord[] }): CourseDeckRows => ({
  ...deck,
  level: level === null ? null : levelSchema.parse(level),
  lessons: lessons.map(toListRow),
});

const withLessons = { lessons: { select: rowSelect, orderBy: { order: "asc" } } } satisfies Prisma.CourseDeckInclude;

@Injectable()
export class PrismaCourseStore implements CourseStore, OnModuleDestroy {
  private readonly db = new PrismaClient();

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
  }

  async listDecks(): Promise<CourseDeckRows[]> {
    // CEFR level names sort correctly as text (A1 < A2 < B1 ...); decks without a level come last.
    const decks = await this.db.courseDeck.findMany({ include: withLessons, orderBy: [{ level: "asc" }, { order: "asc" }] });
    return decks.map(toDeck);
  }

  async getDeck(deckId: string): Promise<CourseDeckRows | null> {
    const deck = await this.db.courseDeck.findUnique({ where: { id: deckId }, include: withLessons });
    return deck ? toDeck(deck) : null;
  }

  async getLesson(id: string): Promise<CourseRowFull | null> {
    const found = await this.db.courseLesson.findUnique({ where: { id } });
    return found ? { ...toListRow(found), draft: content(found.draft), published: content(found.published) } : null;
  }

  async saveDrafts(deck: CourseDeckInfo, updateMeta: boolean, lessons: readonly CourseDraft[], actorId: string): Promise<void> {
    await this.db.$transaction(async (tx) => {
      const { id, ...meta } = deck;
      await tx.courseDeck.upsert({ where: { id }, create: deck, update: updateMeta ? meta : {} });
      for (const lesson of lessons) {
        const draft = {
          draft: lesson.content as Prisma.InputJsonObject,
          draftTitle: lesson.content.title,
          draftCards: lesson.content.cards.length,
        };
        await tx.courseLesson.upsert({
          where: { id: lesson.id },
          create: { id: lesson.id, deckId: id, order: lesson.order, ...draft },
          update: { ...draft, reviewStatus: null, rowVersion: { increment: 1 } },
        });
      }
      await tx.auditLog.create({ data: courseAudit("course.import", actorId, id, { lessons: lessons.map((l) => l.id) }) });
      // Up to 200 upserts to a distant database can pass the 5 s default.
    }, { timeout: IMPORT_TIMEOUT_MS });
  }

  async change(id: string, rowVersion: number, move: CourseMove, actorId: string): Promise<CourseRow | null> {
    return this.db.$transaction(async (tx) => {
      const found = await tx.courseLesson.findUnique({ where: { id } });
      if (!found || found.rowVersion !== rowVersion) return null;
      const data: Prisma.CourseLessonUpdateManyMutationInput =
        move === "submit"
          ? { reviewStatus: "in_review" }
          : move === "hide"
          ? { hidden: true }
          : found.draft === null
            ? { hidden: false, reviewStatus: null }
            : {
                hidden: false,
                reviewStatus: null,
                published: found.draft as Prisma.InputJsonValue,
                publishedTitle: found.draftTitle,
                publishedCards: found.draftCards,
                draft: Prisma.DbNull,
                draftTitle: null,
                draftCards: null,
                version: { increment: 1 },
              };
      const { count } = await tx.courseLesson.updateMany({ where: { id, rowVersion }, data: { ...data, rowVersion: { increment: 1 } } });
      if (count === 0) return null;
      await tx.auditLog.create({ data: courseAudit(`course.${move}`, actorId, id, {}) });
      return toListRow(await tx.courseLesson.findUniqueOrThrow({ where: { id } }));
    });
  }
}

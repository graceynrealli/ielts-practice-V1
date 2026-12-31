import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  buildCourseQuiz,
  courseCardsDoneSchema,
  courseImportSchema,
  courseLessonId,
  courseQuizSubmitSchema,
  gradeCourseQuiz,
  hasPermission,
  openCourseLessons,
  parseCourseFile,
  vocabRowVersionSchema,
  type AdminCourseDeck,
  type AdminCourseLesson,
  type AdminCourseLessonRow,
  type CourseAward,
  type CourseDeckInfo,
  type CourseDeck,
  type CourseDeckSummary,
  type CourseImportAction,
  type CourseImportResult,
  type CourseLesson,
  type CourseLessonStatus,
  type CourseProgress,
  type CourseQuizResult,
  difficultySchema,
} from "@ielts/shared";
import type { ZodTypeAny, z } from "zod";
import { CMS_STORE, type CmsStore } from "../cms/cms-store";
import { PROGRAM_STORE, type ProgramStore } from "../programs/program-store";
import { STORE, type CourseMode, type Store } from "../store/store";
import { resolvePlacement } from "../programs/placement";
import { deckIdOf, newGroupDeck, placeCardLessons } from "./card-placement";
import { COURSE_STORE, type CourseDeckRows, type CourseDraft, type CourseMove, type CourseRow, type CourseStore } from "./course-store";

const parse = <S extends ZodTypeAny>(schema: S, input: unknown): z.output<S> => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new BadRequestException({ errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  }
  return parsed.data;
};

/** Ids are kebab-case; anything else (such as a NUL byte) would reach the database and fail there as a 500. */
const assertId = (id: string): void => {
  if (!/^[a-z0-9-]+$/.test(id)) throw new NotFoundException();
};

const isLive = (row: CourseRow): boolean => row.publishedCards !== null && !row.hidden;

export const statusOf = (row: CourseRow): CourseLessonStatus => {
  if (row.hidden) return "hidden";
  if (row.publishedCards === null) return row.inReview ? "in_review" : "draft";
  if (row.draftCards === null) return "published";
  return row.inReview ? "in_review" : "published_with_draft";
};

const toAdminRow = (row: CourseRow): AdminCourseLessonRow => ({
  id: row.id,
  order: row.order,
  title: row.draftTitle ?? row.publishedTitle ?? "",
  cardCount: row.draftCards ?? row.publishedCards ?? 0,
  status: statusOf(row),
  rowVersion: row.rowVersion,
  live: isLive(row),
});

/** null for a deck without a CEFR level: learners do not see it (R12). */
const toSummary = ({ lessons, level, ...deck }: CourseDeckRows): CourseDeckSummary | null => {
  if (level === null) return null;
  const live = lessons.filter(isLive);
  return { ...deck, level, lessonCount: live.length, cardCount: live.reduce((sum, l) => sum + (l.publishedCards ?? 0), 0) };
};

@Injectable()
export class CourseService {
  constructor(
    @Inject(COURSE_STORE) private readonly course: CourseStore,
    @Inject(STORE) private readonly store: Store,
    @Inject(CMS_STORE) private readonly cms: CmsStore,
    @Inject(PROGRAM_STORE) private readonly programs: ProgramStore,
  ) {}

  // ---- Learner ------------------------------------------------------------------------------------

  async decks(): Promise<CourseDeckSummary[]> {
    return (await this.course.listDecks()).flatMap((found) => {
      const deck = toSummary(found);
      return deck && deck.lessonCount > 0 ? [deck] : [];
    });
  }

  async deck(deckId: string): Promise<CourseDeck> {
    assertId(deckId);
    const found = await this.course.getDeck(deckId);
    const summary = found ? toSummary(found) : null;
    if (!found || !summary || summary.lessonCount === 0) throw new NotFoundException();
    const lessons = found.lessons.filter(isLive).map((l) => ({ id: l.id, order: l.order, title: l.publishedTitle ?? "", cardCount: l.publishedCards ?? 0 }));
    return { ...summary, lessons };
  }

  async lesson(id: string): Promise<CourseLesson> {
    assertId(id);
    const row = await this.course.getLesson(id);
    if (!row || !row.published || row.hidden) throw new NotFoundException();
    const deck = await this.course.getDeck(row.deckId);
    if (!deck || deck.level === null) throw new NotFoundException();
    return {
      id: row.id,
      deckId: row.deckId,
      deckTitle: deck.title,
      order: row.order,
      title: row.published.title,
      version: row.version,
      cards: row.published.cards,
    };
  }

  async progress(userId: string): Promise<CourseProgress[]> {
    const byLesson = new Map<string, CourseProgress>();
    for (const { lessonId, mode, passedAt } of await this.store.listCourseProgress(userId)) {
      const entry = byLesson.get(lessonId) ?? { lessonId, cardsDone: false, passed: [] };
      const at = passedAt.toISOString();
      // ISO times in UTC compare correctly as text.
      if (!entry.updatedAt || at > entry.updatedAt) entry.updatedAt = at;
      if (mode === "cards") entry.cardsDone = true;
      else entry.passed.push(difficultySchema.parse(mode));
      byLesson.set(lessonId, entry);
    }
    return [...byLesson.values()];
  }

  async cardsDone(userId: string, lessonId: string, body: unknown): Promise<CourseAward> {
    const { version } = parse(courseCardsDoneSchema, body);
    const lesson = await this.current(lessonId, version);
    await this.assertOpen(userId, lesson);
    return this.store.awardCourse(userId, lessonId, "cards");
  }

  /** The quiz is rebuilt from the seed and graded here: the client's score is never taken. */
  async quiz(userId: string, lessonId: string, body: unknown): Promise<CourseQuizResult> {
    const { version, difficulty, seed, answers } = parse(courseQuizSubmitSchema, body);
    const lesson = await this.current(lessonId, version);
    const done = await this.store.listCourseProgress(userId);
    if (!done.some((p) => p.lessonId === lessonId && p.mode === "cards")) {
      throw new ConflictException({ reason: "cards_not_done", message: "Học hết thẻ trước khi làm bài tập." });
    }
    const questions = buildCourseQuiz(lesson.cards, difficulty, seed);
    if (answers.length !== questions.length) throw new BadRequestException("answers does not match the quiz");
    const grade = gradeCourseQuiz(questions, answers);
    const award = grade.passed ? await this.store.awardCourse(userId, lessonId, difficulty satisfies CourseMode) : await this.noAward(userId);
    return { ...grade, ...award };
  }

  /** R5 on the server: the XP of a lesson cannot be taken before the lesson before it is done. */
  private async assertOpen(userId: string, lesson: CourseLesson): Promise<void> {
    const deck = await this.course.getDeck(lesson.deckId);
    const open = openCourseLessons(deck?.lessons.filter(isLive) ?? [], await this.progress(userId));
    if (!open.has(lesson.id)) throw new ConflictException({ reason: "locked", message: "Học xong bài trước đã." });
  }

  private async noAward(userId: string): Promise<CourseAward> {
    return { xpAwarded: 0, totalXp: (await this.store.xpTotals(userId)).totalXp };
  }

  private async current(lessonId: string, version: number): Promise<CourseLesson> {
    const lesson = await this.lesson(lessonId);
    if (lesson.version !== version) throw new ConflictException({ reason: "stale", message: "Bài này vừa được cập nhật, hãy tải lại." });
    return lesson;
  }

  // ---- Admin ----------------------------------------------------------------------------------------

  async adminDecks(): Promise<AdminCourseDeck[]> {
    return (await this.course.listDecks()).map(({ lessons, ...deck }) => ({ ...deck, lessons: lessons.map(toAdminRow) }));
  }

  async adminLesson(id: string): Promise<AdminCourseLesson> {
    const row = await this.course.getLesson(id);
    if (!row) throw new NotFoundException();
    return { ...toAdminRow(row), deckId: row.deckId, draft: row.draft, published: row.published };
  }

  /** A file of the import format with the newest content of every lesson. */
  async exportDeck(deckId: string) {
    const found = await this.course.getDeck(deckId);
    if (!found) throw new NotFoundException();
    const { lessons, level, ...meta } = found;
    const deck = level === null ? meta : { ...meta, level };
    const full = await Promise.all(lessons.map((l) => this.course.getLesson(l.id)));
    return {
      deck,
      lessons: full.flatMap((row) => {
        const content = row?.draft ?? row?.published;
        return row && content ? [{ order: row.order, ...content }] : [];
      }),
    };
  }

  async import(actorId: string, body: unknown): Promise<CourseImportResult> {
    const { file, dryRun, placement } = parse(courseImportSchema, body);
    const parsed = parseCourseFile(file);
    if ("errors" in parsed) throw new BadRequestException({ errors: parsed.errors });
    const { lessons } = parsed.file;
    const spot = placement ? await resolvePlacement(this.programs, placement) : null;
    // With a placement the group decides the deck, whatever the file says.
    const existing = await this.course.getDeck(spot ? deckIdOf(spot.group) : parsed.file.deck.id);
    let deck: CourseDeckInfo;
    if (spot) {
      deck = existing ? { id: existing.id, level: existing.level, title: existing.title, order: existing.order } : newGroupDeck(spot, parsed.file.deck.level);
    } else {
      const level = parsed.file.deck.level ?? existing?.level ?? null;
      if (!existing && level === null) throw new BadRequestException({ errors: [{ path: "deck.level", message: "Bộ mới cần trình độ, hoặc chọn khoá và nhóm" }] });
      deck = { ...parsed.file.deck, level };
    }

    const changed: CourseDraft[] = [];
    const report: CourseImportResult["lessons"] = [];
    for (const { order, ...content } of lessons) {
      const id = courseLessonId(deck.id, order);
      const row = await this.course.getLesson(id);
      const newest = row?.draft ?? row?.published ?? null;
      // Both sides went through the same schema, so equal content serialises the same way.
      const action: CourseImportAction = !row ? "create" : sameContent(newest, content) ? "unchanged" : "update";
      if (action !== "unchanged") changed.push({ id, order, content });
      report.push({ id, title: content.title, cardCount: content.cards.length, action });
    }
    // A file of another deck numbers its lessons from 1 as well: it must not write over the group's lessons.
    if (spot && existing && parsed.file.deck.id !== deck.id) {
      const errors = report.flatMap((lesson, index) => (lesson.action === "update"
        ? [{ path: `lessons.${index}.order`, message: `Nhóm này đã có bộ thẻ, số ${lessons[index]?.order} đã có bài khác. Đổi "order" trong file, hoặc đặt deck.id là "${deck.id}" nếu muốn sửa bài đó.` }]
        : []));
      if (errors.length > 0) throw new BadRequestException({ errors });
    }
    if (!dryRun) {
      // The deck's name and place are visible at once, so changing them needs the publish right.
      const updateMeta = !spot && hasPermission(await this.cms.permissionsOf(actorId), "vocab.publish");
      await this.course.saveDrafts(deck, updateMeta, changed, actorId);
      // Also for unchanged lessons, so a placement that failed last time is made now.
      await placeCardLessons(this.programs, deck, report.map((l) => l.id), spot);
    }
    return { deck, lessons: report };
  }

  async move(actorId: string, id: string, move: CourseMove, body: unknown): Promise<AdminCourseLessonRow> {
    const { rowVersion } = parse(vocabRowVersionSchema, body);
    const current = await this.course.getLesson(id);
    if (!current) throw new NotFoundException();
    if (move === "hide" && !isLive(current)) throw new ConflictException({ message: "Bài này chưa đăng nên không ẩn được." });
    if (move === "submit" && current.draft === null) throw new ConflictException({ message: "Không có bản nháp để gửi duyệt." });
    const row = await this.course.change(id, rowVersion, move, actorId);
    if (!row) throw new ConflictException({ message: "Bài này vừa được người khác sửa." });
    return toAdminRow(row);
  }

  /** Publishes every waiting draft of the deck. */
  async publishDeck(actorId: string, deckId: string): Promise<{ published: number }> {
    if (!hasPermission(await this.cms.permissionsOf(actorId), "vocab.publish")) throw new ForbiddenException();
    const deck = await this.course.getDeck(deckId);
    if (!deck) throw new NotFoundException();
    let published = 0;
    // A hidden lesson stays hidden: it comes back only when someone publishes that lesson itself.
    for (const row of deck.lessons.filter((l) => l.draftCards !== null && !l.hidden)) {
      if (await this.course.change(row.id, row.rowVersion, "publish", actorId)) published += 1;
    }
    return { published };
  }
}

/** Key order can differ after a trip through jsonb, so keys are sorted before comparing. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
const sameContent = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);

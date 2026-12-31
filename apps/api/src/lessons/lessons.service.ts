import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional } from "@nestjs/common";
import { lessonSchema, type Difficulty, type Lesson, type Roadmap } from "@ielts/shared";
import { APP_CONFIG, type AppConfig } from "../config";
import { CMS_STORE, type CmsStore } from "../cms/cms-store";
import { fillDifficulty } from "./content-tools";
import { placedLesson, placesByLesson, placesFromContent, type Places } from "./placements";

/**
 * How often an instance that is serving lessons checks for a publish it did not handle itself. Nothing is asked
 * while the lessons are unused: an idle database is then left to sleep (Neon bills the hours it is awake).
 */
const REFRESH_MS = 30_000;

const sortLessons = (lessons: Lesson[]): Lesson[] =>
  [...lessons].sort((a, b) => a.level.localeCompare(b.level) || a.order - b.order);

export const readLessonFiles = (dir: string): Lesson[] =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => lessonSchema.parse(JSON.parse(readFileSync(join(dir, f), "utf8"))));

@Injectable()
export class LessonsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LessonsService.name);
  private lessons: Lesson[];
  /** Where each loaded lesson sits in the learner's tabs. */
  private places: ReadonlyMap<string, Places>;
  private timer: NodeJS.Timeout | undefined;
  /** Whether the lessons have been read since the last check. */
  private used = false;
  /** What the loaded lessons were read at; unset until a load succeeds. */
  private revision: string | undefined;
  /** Lesson ids already warned about, so the 30s refresh does not repeat the legacy warning. */
  private readonly warnedLegacy = new Set<string>();

  /** Starts from the JSON files (the seed); with a CMS store the database takes over once the app starts. */
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Optional() @Inject(CMS_STORE) private readonly store?: CmsStore,
  ) {
    this.lessons = sortLessons(this.loadFiles());
    this.places = new Map(this.lessons.map((l) => [l.id, placesFromContent(l)]));
  }

  async onModuleInit(): Promise<void> {
    if (!this.store) return;
    if ((await this.store.listLessons()).length === 0) await this.seed(this.store);
    await this.refresh();
    this.timer = setInterval(() => {
      if (!this.used) return;
      this.used = false;
      void this.refresh();
    }, REFRESH_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /**
   * Reloads the published lessons if the database has changed; on failure keeps the lessons already loaded.
   * Content is large, so only the revision is read when nothing new has been published.
   */
  async refresh(): Promise<void> {
    if (!this.store) return;
    try {
      // Read before the content: a publish in between is then seen again by the next check.
      const revision = await this.store.publishedRevision();
      if (revision === this.revision) return;
      const [published, placements] = await Promise.all([this.store.listPublished(), this.store.listPlacements()]);
      const places = placesByLesson(placements);
      const parsed = published.flatMap((raw) => {
        const content = this.withDifficulty(raw);
        const result = lessonSchema.safeParse(content);
        if (!result.success) this.logger.error("Skipping a published lesson that no longer matches the schema");
        if (!result.success) return [];
        const placed = placedLesson(result.data, places.get(result.data.id));
        return placed ? [placed] : [];
      });
      this.lessons = sortLessons(parsed);
      this.places = places;
      this.revision = revision;
    } catch (error) {
      this.logger.error(`Could not refresh lessons: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** Imports the JSON files as published version 1; lessons that already exist are left alone, so it can be run again. */
  async seed(store: CmsStore): Promise<number> {
    let added = 0;
    for (const lesson of this.loadFiles()) {
      if (await store.getLesson(lesson.id)) continue;
      try {
        await store.insertLesson({ id: lesson.id, slug: lesson.slug, level: lesson.level, order: lesson.order, tracks: lesson.tracks });
      } catch {
        continue; // another instance seeding at the same moment inserted it first
      }
      const version = await store.insertVersion({ lessonId: lesson.id, status: "draft", content: lesson, authorId: null });
      await store.publishVersion(lesson.id, version.number, version.rowVersion, new Date());
      added += 1;
    }
    return added;
  }

  /** The loaded lessons, noting that someone wants them. */
  private current(): Lesson[] {
    this.used = true;
    return this.lessons;
  }

  findBySlug(slug: string): Lesson | undefined {
    return this.current().find((l) => l.slug === slug);
  }

  exists(lessonId: string): boolean {
    return this.current().some((l) => l.id === lessonId);
  }

  findById(lessonId: string): Lesson | undefined {
    return this.current().find((l) => l.id === lessonId);
  }

  /** true when the published lesson has at least one exercise at this difficulty. */
  hasDifficulty(lessonId: string, difficulty: Difficulty): boolean {
    return this.findById(lessonId)?.exercises.some((e) => e.difficulty === difficulty) ?? false;
  }

  /** The difficulties the published lesson has exercises for (empty when the lesson does not exist). */
  difficultiesOf(lessonId: string): Difficulty[] {
    return [...new Set(this.findById(lessonId)?.exercises.map((e) => e.difficulty) ?? [])];
  }

  /** The lessons placed in the tab's program, grouped by the level and ordered by the position of that placement. */
  roadmap(track: Roadmap["track"]): Roadmap {
    const inTrack = this.current()
      .flatMap(({ id, slug, title }) => {
        const place = this.places.get(id)?.get(track);
        return place ? [{ level: place.level, lesson: { id, slug, title, order: place.order } }] : [];
      })
      .sort((a, b) => a.level.localeCompare(b.level) || a.lesson.order - b.lesson.order);
    const levels = [...new Set(inTrack.map((entry) => entry.level))].map((level) => ({
      level,
      lessons: inTrack.filter((entry) => entry.level === level).map((entry) => entry.lesson),
    }));
    return { track, levels };
  }

  /** Legacy lessons saved before `difficulty` was required get it by rule D1, so they stay served. */
  private withDifficulty(content: unknown): unknown {
    const { content: filled, filled: changed } = fillDifficulty(content);
    if (!changed) return content;
    const id = (content as { id?: unknown }).id;
    const lessonId = typeof id === "string" ? id : "?";
    if (!this.warnedLegacy.has(lessonId)) {
      this.warnedLegacy.add(lessonId);
      this.logger.warn(`Lesson ${lessonId} has exercises without difficulty; assigned by rule`);
    }
    return filled;
  }

  private loadFiles(): Lesson[] {
    // With a database the files are only a seed, so a missing folder is not an error.
    if (this.store && !existsSync(this.config.lessonsDir)) return [];
    return readLessonFiles(this.config.lessonsDir);
  }
}

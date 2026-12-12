import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional } from "@nestjs/common";
import { assignDifficultyByRule, lessonSchema, type Difficulty, type Lesson, type Roadmap } from "@ielts/shared";
import { APP_CONFIG, type AppConfig } from "../config";
import { CMS_STORE, type CmsStore } from "../cms/cms-store";

/** How often each API instance re-reads the published lessons, so an instance that did not handle a publish catches up. */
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
  private timer: NodeJS.Timeout | undefined;
  /** Lesson ids already warned about, so the 30s refresh does not repeat the legacy warning. */
  private readonly warnedLegacy = new Set<string>();

  /** Starts from the JSON files (the seed); with a CMS store the database takes over once the app starts. */
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Optional() @Inject(CMS_STORE) private readonly store?: CmsStore,
  ) {
    this.lessons = sortLessons(this.loadFiles());
  }

  async onModuleInit(): Promise<void> {
    if (!this.store) return;
    if ((await this.store.listLessons()).length === 0) await this.seed(this.store);
    await this.refresh();
    this.timer = setInterval(() => void this.refresh(), REFRESH_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** Reloads the published lessons from the database; on failure keeps the lessons already loaded. */
  async refresh(): Promise<void> {
    if (!this.store) return;
    try {
      const published = await this.store.listPublished();
      const parsed = published.flatMap((raw) => {
        const content = this.withDifficulty(raw);
        const result = lessonSchema.safeParse(content);
        if (!result.success) this.logger.error("Skipping a published lesson that no longer matches the schema");
        return result.success ? [result.data] : [];
      });
      this.lessons = sortLessons(parsed);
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
      await store.publishVersion(lesson.id, version.number, new Date());
      added += 1;
    }
    return added;
  }

  findBySlug(slug: string): Lesson | undefined {
    return this.lessons.find((l) => l.slug === slug);
  }

  exists(lessonId: string): boolean {
    return this.lessons.some((l) => l.id === lessonId);
  }

  findById(lessonId: string): Lesson | undefined {
    return this.lessons.find((l) => l.id === lessonId);
  }

  /** true when the published lesson has at least one exercise at this difficulty. */
  hasDifficulty(lessonId: string, difficulty: Difficulty): boolean {
    return this.findById(lessonId)?.exercises.some((e) => e.difficulty === difficulty) ?? false;
  }

  /** The difficulties the published lesson has exercises for (empty when the lesson does not exist). */
  difficultiesOf(lessonId: string): Difficulty[] {
    return [...new Set(this.findById(lessonId)?.exercises.map((e) => e.difficulty) ?? [])];
  }

  /** Lists only lessons whose `tracks` include the requested track, grouped by level and ordered by `order`. */
  roadmap(track: Roadmap["track"]): Roadmap {
    const inTrack = this.lessons.filter((l) => l.tracks.includes(track));
    const levels = [...new Set(inTrack.map((l) => l.level))].map((level) => ({
      level,
      lessons: inTrack
        .filter((l) => l.level === level)
        .map(({ id, slug, title, order }) => ({ id, slug, title, order })),
    }));
    return { track, levels };
  }

  /** Legacy lessons saved before `difficulty` was required get it by rule D1, so they stay served. */
  private withDifficulty(content: unknown): unknown {
    if (typeof content !== "object" || content === null) return content;
    const record = content as { id?: unknown; exercises?: unknown };
    if (!Array.isArray(record.exercises)) return content;
    const items: unknown[] = record.exercises;
    const isObject = (e: unknown): e is object => typeof e === "object" && e !== null;
    if (!items.some((e) => isObject(e) && !("difficulty" in e))) return content;
    const lessonId = typeof record.id === "string" ? record.id : "?";
    if (!this.warnedLegacy.has(lessonId)) {
      this.warnedLegacy.add(lessonId);
      this.logger.warn(`Lesson ${lessonId} has exercises without difficulty; assigned by rule`);
    }
    // D1 by position over the whole list; an author-assigned difficulty is kept.
    const byRule = assignDifficultyByRule(items.map((e) => (isObject(e) ? e : {})));
    const exercises = items.map((e, i) => (isObject(e) && "difficulty" in e ? e : isObject(e) ? byRule[i] : e));
    return { ...content, exercises };
  }

  private loadFiles(): Lesson[] {
    // With a database the files are only a seed, so a missing folder is not an error.
    if (this.store && !existsSync(this.config.lessonsDir)) return [];
    return readLessonFiles(this.config.lessonsDir);
  }
}

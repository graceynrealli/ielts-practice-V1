import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Inject, Injectable } from "@nestjs/common";
import { lessonSchema, type Lesson, type Roadmap } from "@ielts/shared";
import { APP_CONFIG, type AppConfig } from "../config";

@Injectable()
export class LessonsService {
  private readonly lessons: Lesson[];

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.lessons = readdirSync(config.lessonsDir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => lessonSchema.parse(JSON.parse(readFileSync(join(config.lessonsDir, f), "utf8"))))
      .sort((a, b) => a.level.localeCompare(b.level) || a.order - b.order);
  }

  findBySlug(slug: string): Lesson | undefined {
    return this.lessons.find((l) => l.slug === slug);
  }

  exists(lessonId: string): boolean {
    return this.lessons.some((l) => l.id === lessonId);
  }

  /** IELTS has no content yet, so it is empty. CEFR and grammar group the same lessons by level. */
  roadmap(track: Roadmap["track"]): Roadmap {
    if (track === "ielts") return { track, levels: [] };
    const levels = [...new Set(this.lessons.map((l) => l.level))].map((level) => ({
      level,
      lessons: this.lessons
        .filter((l) => l.level === level)
        .map(({ id, slug, title, order }) => ({ id, slug, title, order })),
    }));
    return { track, levels };
  }
}

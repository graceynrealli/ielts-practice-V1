import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { Exercise, Overview, OverviewQuery } from "@ielts/shared";
import { LessonsService } from "../lessons/lessons.service";
import { buildOverview, rangeStartInstant, type LessonInfo } from "./compute-overview";
import { STATS_STORE, type StatsStore } from "./stats-store";

const exerciseTypes = (exercises: readonly Exercise[]): LessonInfo["exerciseTypes"] => exercises.map((e) => e.type);

@Injectable()
export class StatsService {
  constructor(
    @Inject(STATS_STORE) private readonly store: StatsStore,
    private readonly lessons: LessonsService,
  ) {}

  async overview(query: OverviewQuery, now: Date = new Date()): Promise<Overview> {
    const data = await this.store.load({ since: rangeStartInstant(query.range, now), userId: query.userId ?? null });
    if (query.userId !== undefined && !data.learners.some((l) => l.userId === query.userId)) throw new NotFoundException("Learner not found");
    return buildOverview(
      query,
      data,
      (lessonId) => {
        const lesson = this.lessons.findById(lessonId);
        return lesson ? { title: lesson.title, exerciseTypes: exerciseTypes(lesson.exercises) } : undefined;
      },
      now,
    );
  }
}

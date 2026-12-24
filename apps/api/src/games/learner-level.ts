import { learnerLevelFrom, type VocabLevel } from "@ielts/shared";
import type { LessonsService } from "../lessons/lessons.service";
import type { Store } from "../store/store";

/** The level a learner plays word games at, from the lessons they have opened. */
export const learnerLevelOf = async (userId: string, store: Store, lessons: LessonsService): Promise<VocabLevel> =>
  learnerLevelFrom((await store.listProgress(userId)).flatMap((p) => {
    const lessonLevel = lessons.findById(p.lessonId)?.level;
    return lessonLevel ? [lessonLevel] : [];
  }));

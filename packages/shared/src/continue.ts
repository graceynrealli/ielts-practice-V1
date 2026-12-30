import type { ProgressEntry, Roadmap, RoadmapLesson } from "./api";
import { openCourseLessons, type CourseDeck, type CourseProgress } from "./course";
import type { Track } from "./index";
import type { Level } from "./lesson";
import { nextLesson } from "./progress";

/** The most items the "Học tiếp" card shows; the rest is one tap away in the roadmap. */
export const CONTINUE_LIMIT = 2;

export type ContinueItem =
  | { kind: "path"; track: Track; level: Level; lesson: RoadmapLesson; started: boolean; lastAt: number }
  | { kind: "vocab"; deck: CourseDeck; lesson: CourseDeck["lessons"][number]; done: number; total: number; lastAt: number };

export type ContinueInput = {
  /** In the order that decides ties and which track keeps a shared lesson. */
  roadmaps: readonly Roadmap[];
  progress: readonly ProgressEntry[];
  decks: readonly CourseDeck[];
  course: readonly CourseProgress[];
};

const time = (value: string | undefined): number => {
  const ms = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(ms) ? 0 : ms;
};

const lessonIds = (roadmap: Roadmap): string[] => roadmap.levels.flatMap((lv) => lv.lessons.map((l) => l.id));

const pathItem = (roadmap: Roadmap, progress: readonly ProgressEntry[], lastAt: number): ContinueItem | null => {
  const next = nextLesson(roadmap, progress);
  if (next.kind === "done") return null;
  return { kind: "path", track: roadmap.track, level: next.level, lesson: next.lesson, started: lastAt > 0, lastAt };
};

/** One item per studied track; a track that only repeats lessons of an earlier one is left out. */
const pathItems = (roadmaps: readonly Roadmap[], progress: readonly ProgressEntry[]): ContinueItem[] => {
  const studiedAt = new Map(progress.map((p) => [p.lessonId, time(p.updatedAt)]));
  const started = roadmaps
    .map((roadmap) => {
      const studied = lessonIds(roadmap).filter((id) => studiedAt.has(id));
      return { roadmap, studied, lastAt: Math.max(0, ...studied.map((id) => studiedAt.get(id) ?? 0)) };
    })
    .filter((t) => t.studied.length > 0)
    // The sort is stable: tracks studied at the same time stay in the given order.
    .sort((a, b) => b.lastAt - a.lastAt);

  const covered: Set<string>[] = [];
  const offered = new Set<string>();
  return started.flatMap(({ roadmap, studied, lastAt }) => {
    if (covered.some((ids) => studied.every((id) => ids.has(id)))) return [];
    covered.push(new Set(lessonIds(roadmap)));
    const item = pathItem(roadmap, progress, lastAt);
    // Tracks that only partly overlap can still have the same next lesson.
    if (item?.kind !== "path" || offered.has(item.lesson.id)) return [];
    offered.add(item.lesson.id);
    return [{ ...item, started: true }];
  });
};

const vocabItems = (decks: readonly CourseDeck[], course: readonly CourseProgress[]): ContinueItem[] => {
  const byLesson = new Map(course.map((p) => [p.lessonId, p]));
  return decks.flatMap((deck) => {
    const studied = deck.lessons.flatMap((l) => byLesson.get(l.id) ?? []);
    const open = openCourseLessons(deck.lessons, course);
    const lesson = deck.lessons.find((l) => open.has(l.id) && !byLesson.get(l.id)?.cardsDone);
    if (studied.length === 0 || !lesson) return [];
    const done = studied.filter((p) => p.cardsDone).length;
    const lastAt = Math.max(...studied.map((p) => time(p.updatedAt)));
    return [{ kind: "vocab" as const, deck, lesson, done, total: deck.lessons.length, lastAt }];
  });
};

/** The first lesson of the first unfinished track, for a learner with nothing to go back to. */
const firstStart = (roadmaps: readonly Roadmap[], progress: readonly ProgressEntry[]): ContinueItem[] => {
  for (const roadmap of roadmaps) {
    const item = pathItem(roadmap, progress, 0);
    if (item) return [item];
  }
  return [];
};

/** "Học tiếp": up to two places to go back to, the latest first. Empty when everything is finished. */
export function continueItems({ roadmaps, progress, decks, course }: ContinueInput): ContinueItem[] {
  const items = [...pathItems(roadmaps, progress), ...vocabItems(decks, course)].sort((a, b) => b.lastAt - a.lastAt);
  return items.length > 0 ? items.slice(0, CONTINUE_LIMIT) : firstStart(roadmaps, progress);
}

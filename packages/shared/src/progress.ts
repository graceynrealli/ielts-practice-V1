import type { ProgressEntry, Roadmap, RoadmapLesson, Stats } from "./api";
import type { Level } from "./lesson";

export type NextLesson =
  | { kind: "continue"; lesson: RoadmapLesson; level: Level }
  | { kind: "start"; lesson: RoadmapLesson; level: Level }
  | { kind: "done" };

export type LevelProgress = { level: Level; completed: number; total: number };

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * "Học tiếp": the most recently updated in_progress lesson that is in the roadmap;
 * otherwise the first lesson (levels in roadmap order, lessons by `order`) that is not completed;
 * otherwise "done".
 */
export function nextLesson(roadmap: Roadmap, progress: readonly ProgressEntry[]): NextLesson {
  const byId = new Map<string, ProgressEntry>();
  for (const p of progress) byId.set(p.lessonId, p);

  let best: { lesson: RoadmapLesson; level: Level; time: number } | null = null;
  for (const lv of roadmap.levels) {
    for (const lesson of lv.lessons) {
      const p = byId.get(lesson.id);
      if (p?.status !== "in_progress") continue;
      const time = Date.parse(p.updatedAt);
      const t = Number.isNaN(time) ? 0 : time;
      if (best === null || t > best.time) best = { lesson, level: lv.level, time: t };
    }
  }
  if (best) return { kind: "continue", lesson: best.lesson, level: best.level };

  for (const lv of roadmap.levels) {
    const sorted = [...lv.lessons].sort((a, b) => a.order - b.order);
    for (const lesson of sorted) {
      if (byId.get(lesson.id)?.status !== "completed") {
        return { kind: "start", lesson, level: lv.level };
      }
    }
  }
  return { kind: "done" };
}

/** Completed / total lessons per level of the roadmap being viewed. total 0 means "Đang soạn". */
export function levelProgress(roadmap: Roadmap, progress: readonly ProgressEntry[]): LevelProgress[] {
  const done = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lessonId));
  return roadmap.levels.map((lv) => ({
    level: lv.level,
    total: lv.lessons.length,
    completed: lv.lessons.filter((l) => done.has(l.id)).length,
  }));
}

function dayIndex(ms: number, tzOffsetMinutes: number): number {
  return Math.floor((ms + tzOffsetMinutes * MS_PER_MINUTE) / MS_PER_DAY);
}

/**
 * Streak of consecutive local days with at least one attempt.
 * Current streak counts back from today, or from yesterday if today has no attempt.
 * `tzOffsetMinutes` is minutes ahead of UTC (420 = Vietnam). Invalid dates and future dates are ignored.
 */
export function computeStreak(
  dates: readonly (string | Date)[],
  now: Date,
  tzOffsetMinutes = 420,
): Pick<Stats, "currentStreakDays" | "longestStreakDays"> {
  const today = dayIndex(now.getTime(), tzOffsetMinutes);
  const days = new Set<number>();
  for (const d of dates) {
    const ms = (d instanceof Date ? d : new Date(d)).getTime();
    if (Number.isNaN(ms)) continue;
    const idx = dayIndex(ms, tzOffsetMinutes);
    if (idx <= today) days.add(idx);
  }
  if (days.size === 0) return { currentStreakDays: 0, longestStreakDays: 0 };

  const sorted = [...days].sort((a, b) => a - b);
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] === (sorted[i - 1] ?? 0) + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  let current = 0;
  let cursor = days.has(today) ? today : today - 1;
  while (days.has(cursor)) {
    current++;
    cursor--;
  }
  return { currentStreakDays: current, longestStreakDays: longest };
}

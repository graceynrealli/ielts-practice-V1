import type { LevelProgress } from "@ielts/shared";

/** "A1 · 3/16": the first level still being studied, or the last one with lessons when all are finished. */
export const currentLevelValue = (levels: readonly LevelProgress[]): string => {
  const withLessons = levels.filter((l) => l.total > 0);
  const current = withLessons.find((l) => l.completed < l.total) ?? withLessons.at(-1);
  return current ? `${current.level} · ${current.completed}/${current.total}` : "";
};

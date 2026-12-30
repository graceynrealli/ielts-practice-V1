import { DIFFICULTIES, type LevelProgress, type XpValues } from "@ielts/shared";

/** "A1 · 3/16": the first level still being studied, or the last one with lessons when all are finished. */
export const currentLevelValue = (levels: readonly LevelProgress[]): string => {
  const withLessons = levels.filter((l) => l.total > 0);
  const current = withLessons.find((l) => l.completed < l.total) ?? withLessons.at(-1);
  return current ? `${current.level} · ${current.completed}/${current.total}` : "";
};

/** What the XP page shows. A split that could not be loaded is an error, never "no XP yet". */
export const xpViewState = (ready: boolean, xp: XpValues | null, gameXp: number | undefined): "loading" | "error" | "empty" | "ready" => {
  if (!ready) return "loading";
  if (!xp) return "error";
  return (gameXp ?? 0) === 0 && DIFFICULTIES.every((d) => xp[d] === 0) ? "empty" : "ready";
};

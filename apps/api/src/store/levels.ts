import { DIFFICULTIES, highestOf, type Difficulty } from "@ielts/shared";
import type { LevelEntry, ProgressExtras } from "./store";

/** One entry per difficulty the lesson has: passed beats attempted, the best score is kept. */
export const normalizeLevelEntries = (levels: readonly LevelEntry[] | undefined, available: readonly Difficulty[]): LevelEntry[] =>
  DIFFICULTIES.flatMap((difficulty) => {
    if (!available.includes(difficulty)) return [];
    const mine = (levels ?? []).filter((l) => l.difficulty === difficulty);
    if (mine.length === 0) return [];
    const scores = mine.flatMap((l) => (l.score === undefined ? [] : [l.score]));
    const entry: LevelEntry = { difficulty, status: mine.some((l) => l.status === "passed") ? "passed" : "attempted" };
    if (scores.length > 0) entry.score = Math.max(...scores);
    return [entry];
  });

/** The difficulty a PUT may raise `highest_difficulty` to: the one just passed plus every passed level of a merge. */
export const highestCandidate = (
  status: "in_progress" | "completed",
  extras: ProgressExtras | undefined,
  entries: readonly LevelEntry[],
): Difficulty | null => {
  let highest: Difficulty | null = null;
  if (status === "completed" && extras?.difficulty && extras.availableDifficulties.includes(extras.difficulty)) {
    highest = extras.difficulty;
  }
  for (const entry of entries) if (entry.status === "passed") highest = highestOf(highest, entry.difficulty);
  return highest;
};

import { z } from "zod";
import type { Exercise } from "./lesson";

export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof difficultySchema>;

/** Display order, ascending: also the order used by `highestOf`. */
export const DIFFICULTIES: readonly Difficulty[] = difficultySchema.options;

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Dễ", medium: "Vừa", hard: "Khó" };

const RANK: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 };

/** Highest of two optional difficulties; null when both are missing. Never lowers. */
export const highestOf = (
  a: Difficulty | null | undefined,
  b: Difficulty | null | undefined,
): Difficulty | null => {
  if (!a) return b ?? null;
  if (!b) return a;
  return RANK[b] > RANK[a] ? b : a;
};

/** Per-difficulty result of a full attempt: no entry means "Chưa làm" (AC4). */
export const levelStateSchema = z.object({
  difficulty: difficultySchema,
  status: z.enum(["attempted", "passed"]),
  bestScore: z.number().int().min(0).max(100).nullable().optional(),
});
export type LevelState = z.infer<typeof levelStateSchema>;

export type LevelStatus = "not_started" | "attempted" | "passed";

/** Card status for one difficulty from the list of level states (AC3, AC4). */
export const levelStatusOf = (
  levels: readonly Pick<LevelState, "difficulty" | "status">[] | null | undefined,
  difficulty: Difficulty,
): LevelStatus => {
  const found = levels?.find((l) => l.difficulty === difficulty);
  if (!found) return "not_started";
  return found.status === "passed" ? "passed" : "attempted";
};

/** D1 split sizes for `n` levels: thirds, remainder 1 -> Vừa, remainder 2 -> Dễ and Vừa. */
export const difficultySplit = (n: number): Record<Difficulty, number> => {
  const count = Math.max(0, Math.floor(n));
  const base = Math.floor(count / 3);
  const rest = count % 3;
  return {
    easy: base + (rest === 2 ? 1 : 0),
    medium: base + (rest >= 1 ? 1 : 0),
    hard: base,
  };
};

/**
 * D1: assigns difficulty by position (first third Dễ, middle Vừa, last Khó), keeping order.
 * Returns new objects; every other key is copied untouched. Replaces an existing `difficulty`.
 */
export const assignDifficultyByRule = <T extends object>(
  exercises: readonly T[],
): (T & { difficulty: Difficulty })[] => {
  const split = difficultySplit(exercises.length);
  return exercises.map((exercise, index) => {
    const difficulty: Difficulty =
      index < split.easy ? "easy" : index < split.easy + split.medium ? "medium" : "hard";
    return { ...exercise, difficulty };
  });
};

export interface DifficultyExercises {
  exercises: Exercise[];
  /** `indexMap[i]` is the index in the original lesson of `exercises[i]` (answer keys use the original, AC26). */
  indexMap: number[];
}

/** The exercises of one difficulty, in lesson order, with their original indexes. */
export const exercisesForDifficulty = (
  lesson: { exercises: readonly Exercise[] },
  difficulty: Difficulty,
): DifficultyExercises => {
  const exercises: Exercise[] = [];
  const indexMap: number[] = [];
  lesson.exercises.forEach((exercise, index) => {
    if (exercise.difficulty !== difficulty) return;
    exercises.push(exercise);
    indexMap.push(index);
  });
  return { exercises, indexMap };
};

export interface DifficultySummary {
  difficulty: Difficulty;
  /** Number of exercises (cấp) at this difficulty. */
  levels: number;
  /** Number of questions at this difficulty, `open` ones included (D6). */
  questions: number;
}

/** Cards for the level picker: Dễ, Vừa, Khó order, empty difficulties hidden (AC5). */
export const difficultySummary = (lesson: { exercises: readonly Exercise[] }): DifficultySummary[] =>
  DIFFICULTIES.flatMap((difficulty) => {
    const picked = lesson.exercises.filter((e) => e.difficulty === difficulty);
    if (picked.length === 0) return [];
    return [{ difficulty, levels: picked.length, questions: picked.reduce((sum, e) => sum + e.items.length, 0) }];
  });

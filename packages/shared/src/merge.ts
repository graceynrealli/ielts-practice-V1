import type { ProgressEntry, ProgressStatus } from "./api";
import { DIFFICULTIES, highestOf, type Difficulty, type LevelState } from "./difficulty";
import type { GuestLevel } from "./xp";

export type GuestAttempt = {
  clientAttemptId: string;
  lessonId: string;
  score: number;
  answers: Record<string, unknown>;
  createdAt: string;
  /** Absent on attempts saved before FEAT-014. */
  difficulty?: Difficulty;
  mode?: "full" | "retry";
  passed?: boolean;
  /** XP the guest was shown for this attempt (display only; the server decides on merge, Q12). */
  xpAwarded?: number;
};

export type GuestSnapshot = {
  progress: ProgressEntry[];
  attempts: GuestAttempt[];
  /** Per (lesson, difficulty) results and XP kept on the device; absent on old snapshots. */
  levels?: GuestLevel[];
};

export type MergeResult = { merged: ProgressEntry[]; toUpload: ProgressEntry[] };

const RANK: Record<ProgressStatus, number> = { in_progress: 1, completed: 2 };

function maxScore(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

/** Per difficulty: `passed` beats `attempted`, best score is the max; neither side loses a level. */
function mergeLevels(local: readonly LevelState[], remote: readonly LevelState[]): LevelState[] {
  const out: LevelState[] = [];
  for (const difficulty of DIFFICULTIES) {
    const l = local.find((x) => x.difficulty === difficulty);
    const r = remote.find((x) => x.difficulty === difficulty);
    if (!l && !r) continue;
    if (!l || !r) {
      out.push({ ...(l ?? r)! });
      continue;
    }
    const status = l.status === "passed" || r.status === "passed" ? "passed" : "attempted";
    const bestScore = maxScore(l.bestScore ?? null, r.bestScore ?? null);
    out.push({ difficulty, status, bestScore });
  }
  return out;
}

const sameLevels = (a: readonly LevelState[], b: readonly LevelState[]): boolean =>
  a.length === b.length &&
  a.every((x, i) => x.difficulty === b[i]?.difficulty && x.status === b[i]?.status && (x.bestScore ?? null) === (b[i]?.bestScore ?? null));

function mergeEntry(local: ProgressEntry, remote: ProgressEntry): ProgressEntry {
  const status = RANK[local.status] > RANK[remote.status] ? local.status : remote.status;
  const score = maxScore(local.score, remote.score);
  const highestDifficulty = highestOf(local.highestDifficulty, remote.highestDifficulty);
  const remoteLevels = remote.levels ?? [];
  const levels = mergeLevels(local.levels ?? [], remoteLevels);
  const sameLevelsAsRemote = sameLevels(levels, remoteLevels);
  if (
    status === remote.status &&
    score === remote.score &&
    highestDifficulty === (remote.highestDifficulty ?? null) &&
    sameLevelsAsRemote
  ) {
    return remote;
  }
  const updatedAt = local.updatedAt > remote.updatedAt ? local.updatedAt : remote.updatedAt;
  const merged: ProgressEntry = { lessonId: remote.lessonId, status, score, updatedAt };
  if (highestDifficulty !== null) merged.highestDifficulty = highestDifficulty;
  else if (remote.highestDifficulty === null) merged.highestDifficulty = null;
  if (levels.length > 0 || remote.levels !== undefined) merged.levels = levels;
  return merged;
}

/** Pure per-lesson merge of guest progress into account progress. Never lowers remote progress. */
export function mergeProgress(local: readonly ProgressEntry[], remote: readonly ProgressEntry[]): MergeResult {
  const byLesson = new Map<string, ProgressEntry>(remote.map((r) => [r.lessonId, { ...r }]));
  const toUpload: ProgressEntry[] = [];
  for (const l of local) {
    const r = byLesson.get(l.lessonId);
    if (!r) {
      byLesson.set(l.lessonId, { ...l });
      toUpload.push({ ...l });
      continue;
    }
    const m = mergeEntry(l, r);
    if (m !== r) {
      byLesson.set(l.lessonId, m);
      toUpload.push(m);
    }
  }
  return { merged: [...byLesson.values()], toUpload };
}

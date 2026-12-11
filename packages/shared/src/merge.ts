import type { ProgressEntry, ProgressStatus } from "./api";

export type GuestAttempt = {
  clientAttemptId: string;
  lessonId: string;
  score: number;
  answers: Record<string, unknown>;
  createdAt: string;
};

export type GuestSnapshot = { progress: ProgressEntry[]; attempts: GuestAttempt[] };

export type MergeResult = { merged: ProgressEntry[]; toUpload: ProgressEntry[] };

const RANK: Record<ProgressStatus, number> = { in_progress: 1, completed: 2 };

function maxScore(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

function mergeEntry(local: ProgressEntry, remote: ProgressEntry): ProgressEntry {
  const status = RANK[local.status] > RANK[remote.status] ? local.status : remote.status;
  const score = maxScore(local.score, remote.score);
  if (status === remote.status && score === remote.score) return remote;
  const updatedAt = local.updatedAt > remote.updatedAt ? local.updatedAt : remote.updatedAt;
  return { lessonId: remote.lessonId, status, score, updatedAt };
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

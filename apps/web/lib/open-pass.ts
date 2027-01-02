import type { AttemptSummary, ProgressEntry } from "@ielts/shared";

/**
 * Attempts that passed a level with open questions only. They are stored with score 0, like a total fail; what
 * tells them apart is a level that is passed without ever having scored (a graded pass needs 100).
 */
export const openPassIds = (attempts: readonly AttemptSummary[], progress: readonly ProgressEntry[]): Set<string> =>
  new Set(
    attempts
      .filter((a) => a.score === 0 && progress.some((p) =>
        p.lessonId === a.lessonId && p.levels?.some((l) => l.difficulty === a.difficulty && l.status === "passed" && !l.bestScore)))
      .map((a) => a.id),
  );

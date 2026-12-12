import {
  DEFAULT_XP_CONFIG,
  awardGuestLevel,
  guestLevelSchema,
  highestOf,
  mergeProgress,
  type Difficulty,
  type GuestAttempt,
  type GuestLevel,
  type GuestSnapshot,
  type LevelState,
  type ProgressEntry,
  type ProgressStatus,
  type XpValues,
} from "@ielts/shared";
import type { KeyValueStore } from "./storage";

/** Guest progress and attempts on this device. Never holds tokens or secrets. */
export const GUEST_KEY = "ielts-guest-v1";
/** Old attempts are dropped first so the key never grows without bound. */
export const MAX_GUEST_ATTEMPTS = 100;

const DEFAULT_CONFIG: XpValues = { ...DEFAULT_XP_CONFIG };

const emptySnapshot = (): GuestSnapshot => ({ progress: [], attempts: [], levels: [] });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const isProgressEntry = (v: unknown): v is ProgressEntry =>
  isRecord(v) &&
  typeof v["lessonId"] === "string" &&
  (v["status"] === "in_progress" || v["status"] === "completed") &&
  (v["score"] === null || typeof v["score"] === "number") &&
  typeof v["updatedAt"] === "string";

const isAttempt = (v: unknown): v is GuestAttempt =>
  isRecord(v) &&
  typeof v["clientAttemptId"] === "string" &&
  typeof v["lessonId"] === "string" &&
  typeof v["score"] === "number" &&
  isRecord(v["answers"]) &&
  typeof v["createdAt"] === "string";

/** Reads the snapshot; damaged or foreign data is ignored entry by entry, never thrown. */
export const readGuest = async (store: KeyValueStore): Promise<GuestSnapshot> => {
  let raw: string | null;
  try {
    raw = await store.getItem(GUEST_KEY);
  } catch {
    return emptySnapshot();
  }
  if (!raw) return emptySnapshot();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptySnapshot();
    const progress = Array.isArray(parsed["progress"]) ? parsed["progress"].filter(isProgressEntry) : [];
    const attempts = Array.isArray(parsed["attempts"]) ? parsed["attempts"].filter(isAttempt) : [];
    // Snapshots saved before FEAT-014 have no "levels": they read as empty (AC17).
    const levels = Array.isArray(parsed["levels"])
      ? parsed["levels"].flatMap((l): GuestLevel[] => {
          const ok = guestLevelSchema.safeParse(l);
          return ok.success ? [ok.data] : [];
        })
      : [];
    return { progress, attempts, levels };
  } catch {
    return emptySnapshot();
  }
};

/** false when the device refused the write. */
const writeGuest = async (store: KeyValueStore, snapshot: GuestSnapshot): Promise<boolean> => {
  try {
    await store.setItem(GUEST_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
};

const levelsOf = (snapshot: GuestSnapshot): GuestLevel[] => snapshot.levels ?? [];

/**
 * Guest progress as the API would return it: each lesson with its per-difficulty results and highest difficulty passed.
 * A lesson that has levels but no progress entry yet is listed as "in_progress".
 */
export const guestEntries = (snapshot: GuestSnapshot, now: Date = new Date()): ProgressEntry[] => {
  const levels = levelsOf(snapshot);
  const lessonIds = [...new Set([...snapshot.progress.map((p) => p.lessonId), ...levels.map((l) => l.lessonId)])];
  return lessonIds.map((lessonId) => {
    const base: ProgressEntry = snapshot.progress.find((p) => p.lessonId === lessonId) ?? {
      lessonId, status: "in_progress", score: null, updatedAt: now.toISOString(),
    };
    const mine = levels.filter((l) => l.lessonId === lessonId);
    if (mine.length === 0) return base;
    const states: LevelState[] = mine.map((l) => ({ difficulty: l.difficulty, status: l.status, bestScore: l.bestScore }));
    const highest = mine.filter((l) => l.status === "passed").reduce<Difficulty | null>((acc, l) => highestOf(acc, l.difficulty), base.highestDifficulty ?? null);
    return { ...base, levels: states, highestDifficulty: highest };
  });
};

const upsertProgress = (snapshot: GuestSnapshot, entry: ProgressEntry): ProgressEntry[] =>
  mergeProgress([entry], snapshot.progress).merged;

/** Marks the lesson "in_progress". Never lowers a completed lesson or its score. */
export const guestMarkStarted = async (store: KeyValueStore, lessonId: string, now: Date = new Date()): Promise<ProgressEntry[]> => {
  const snapshot = await readGuest(store);
  const progress = upsertProgress(snapshot, { lessonId, status: "in_progress", score: null, updatedAt: now.toISOString() });
  await writeGuest(store, { ...snapshot, progress });
  return progress;
};

export interface GuestResult {
  lessonId: string;
  clientAttemptId: string;
  score: number;
  answers: Record<string, unknown>;
  /** Present only for a full run: it completes the lesson. A retry only adds an attempt. */
  completion: { status: Extract<ProgressStatus, "completed">; score: number | null } | null;
  /** FEAT-014: the difficulty that was run. Absent only for results saved by old code. */
  difficulty?: Difficulty;
  mode?: "full" | "retry";
  /** Passed by the client's own rule (an open-only difficulty has score 0 but passes). */
  passed?: boolean;
  /** XP per difficulty: the last loaded config, or the default (AC45). */
  xpConfig?: XpValues;
}

export interface GuestSaved {
  saved: boolean;
  progress: ProgressEntry[];
  /** XP this result gave (0 unless it is the first pass of the difficulty). */
  xpAwarded: number;
  firstPass: boolean;
}

/**
 * Stores one attempt (once per clientAttemptId) and, for a full run, completes the lesson keeping the best score.
 * With a difficulty it also records the level result and gives guest XP once per (lesson, difficulty), the same rule as the server.
 */
export const guestRecordResult = async (
  store: KeyValueStore,
  result: GuestResult,
  now: Date = new Date(),
): Promise<GuestSaved> => {
  const snapshot = await readGuest(store);
  const known = snapshot.attempts.some((a) => a.clientAttemptId === result.clientAttemptId);
  let levels = levelsOf(snapshot);
  let xpAwarded = 0;
  let firstPass = false;
  if (!known && result.difficulty) {
    const award = awardGuestLevel(
      levels,
      result.lessonId,
      result.difficulty,
      { score: result.score, passed: result.passed ?? result.completion !== null, mode: result.mode ?? "full" },
      result.xpConfig ?? DEFAULT_CONFIG,
    );
    levels = award.levels;
    xpAwarded = award.xpAwarded;
    firstPass = award.firstPass;
  }
  const attempt: GuestAttempt = {
    clientAttemptId: result.clientAttemptId,
    lessonId: result.lessonId,
    score: result.score,
    answers: result.answers,
    createdAt: now.toISOString(),
    ...(result.difficulty ? { difficulty: result.difficulty } : {}),
    ...(result.mode ? { mode: result.mode } : {}),
    ...(result.passed !== undefined ? { passed: result.passed } : {}),
    xpAwarded,
  };
  const attempts = known ? snapshot.attempts : [...snapshot.attempts, attempt].slice(-MAX_GUEST_ATTEMPTS);
  const progress = result.completion
    ? upsertProgress(snapshot, {
        lessonId: result.lessonId,
        status: "completed",
        score: result.completion.score,
        updatedAt: now.toISOString(),
        ...(result.difficulty ? { highestDifficulty: result.difficulty } : {}),
      })
    : snapshot.progress;
  const saved = await writeGuest(store, { progress, attempts, levels });
  return { saved, progress, xpAwarded: known ? 0 : xpAwarded, firstPass };
};

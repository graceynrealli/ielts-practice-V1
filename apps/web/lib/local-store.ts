import {
  awardGuestLevel, DEFAULT_XP_CONFIG, DIFFICULTIES, guestLevelSchema, guestTotalXp, highestOf, mergeProgress,
  type Difficulty, type GuestAttempt, type GuestLevel, type GuestSnapshot, type LevelState, type ProgressEntry, type ProgressStatus,
  type XpValues,
} from "@ielts/shared";

/** Guest progress and attempts on this device (AC15). Never holds tokens or secrets. */
export const GUEST_KEY = "ielts-guest-v1";
/** Old attempts are dropped first so the key never grows without bound (localStorage is about 5 MB). */
export const MAX_GUEST_ATTEMPTS = 100;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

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

/** The guest's results of one lesson as level states, Dễ before Vừa before Khó. */
export const levelStatesOf = (levels: readonly GuestLevel[], lessonId: string): LevelState[] =>
  DIFFICULTIES.flatMap((difficulty) => {
    const found = levels.find((l) => l.lessonId === lessonId && l.difficulty === difficulty);
    return found ? [{ difficulty, status: found.status, bestScore: found.bestScore }] : [];
  });

/** Progress entries carry `levels` and `highestDifficulty` derived from the guest levels (the source of truth). */
const withLevels = (progress: readonly ProgressEntry[], levels: readonly GuestLevel[]): ProgressEntry[] =>
  progress.map((entry) => {
    const states = levelStatesOf(levels, entry.lessonId);
    if (states.length === 0) return entry;
    const highest = states.filter((l) => l.status === "passed").reduce<Difficulty | null>((acc, l) => highestOf(acc, l.difficulty), null);
    return { ...entry, levels: states, highestDifficulty: highest };
  });

/** Total XP this device has shown the guest. */
export const guestXpTotal = (storage: StorageLike): number => guestTotalXp(readGuest(storage).levels ?? []);

/** Reads the snapshot; damaged or foreign data is ignored entry by entry, never thrown. Old snapshots have no `levels`. */
export const readGuest = (storage: StorageLike): GuestSnapshot => {
  let raw: string | null;
  try {
    raw = storage.getItem(GUEST_KEY);
  } catch {
    return emptySnapshot();
  }
  if (!raw) return emptySnapshot();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptySnapshot();
    const progress = Array.isArray(parsed["progress"]) ? parsed["progress"].filter(isProgressEntry) : [];
    const attempts = Array.isArray(parsed["attempts"]) ? parsed["attempts"].filter(isAttempt) : [];
    const levels = Array.isArray(parsed["levels"])
      ? parsed["levels"].flatMap((l: unknown) => {
          const ok = guestLevelSchema.safeParse(l);
          return ok.success ? [ok.data] : [];
        })
      : [];
    return { progress: withLevels(progress, levels), attempts, levels };
  } catch {
    return emptySnapshot();
  }
};

/** false when the browser refused the write (private mode, quota). */
const writeGuest = (storage: StorageLike, snapshot: GuestSnapshot): boolean => {
  try {
    storage.setItem(GUEST_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
};

const upsertProgress = (snapshot: GuestSnapshot, entry: ProgressEntry): ProgressEntry[] =>
  mergeProgress([entry], snapshot.progress).merged;

/** AC13: marks the lesson "in_progress". Never lowers a completed lesson or its score. */
export const guestMarkStarted = (storage: StorageLike, lessonId: string, now: Date = new Date()): ProgressEntry[] => {
  const snapshot = readGuest(storage);
  const progress = upsertProgress(snapshot, { lessonId, status: "in_progress", score: null, updatedAt: now.toISOString() });
  writeGuest(storage, { ...snapshot, progress });
  return progress;
};

export interface GuestResult {
  lessonId: string;
  clientAttemptId: string;
  score: number;
  answers: Record<string, unknown>;
  /** Present only for a full run: it completes the lesson. A retry only adds an attempt (AC6). */
  completion: { status: Extract<ProgressStatus, "completed">; score: number | null } | null;
  /** The level that was run (FEAT-014). Absent for results from before levels. */
  difficulty?: Difficulty;
  mode?: "full" | "retry";
  /** Passed by the client's own rule (right on every graded item). */
  passed?: boolean;
  /** XP values to award with; the last loaded server config, else the default (AC45). */
  xpConfig?: XpValues;
}

export interface GuestSaved {
  saved: boolean;
  progress: ProgressEntry[];
  /** XP this attempt gave (0 unless it is the first pass of the lesson and level, AC45). */
  xpAwarded: number;
  firstPass: boolean;
  totalXp: number;
}

/**
 * AC15, AC45: stores one attempt (once per clientAttemptId) and, for a full run, completes the lesson keeping the best score.
 * With a difficulty it also records the level result and awards XP with the same rules as the server.
 */
export const guestRecordResult = (storage: StorageLike, result: GuestResult, now: Date = new Date()): GuestSaved => {
  const snapshot = readGuest(storage);
  const known = snapshot.attempts.some((a) => a.clientAttemptId === result.clientAttemptId);
  const mode = result.mode ?? "full";
  const passed = result.passed ?? result.completion !== null;

  let levels = snapshot.levels ?? [];
  let xpAwarded = 0;
  let firstPass = false;
  if (result.difficulty && !known) {
    const award = awardGuestLevel(levels, result.lessonId, result.difficulty, { score: result.score, passed, mode }, result.xpConfig ?? DEFAULT_XP_CONFIG);
    levels = award.levels;
    xpAwarded = award.xpAwarded;
    firstPass = award.firstPass;
  }

  const attempts = known
    ? snapshot.attempts
    : [
        ...snapshot.attempts,
        {
          clientAttemptId: result.clientAttemptId,
          lessonId: result.lessonId,
          score: result.score,
          answers: result.answers,
          createdAt: now.toISOString(),
          ...(result.difficulty ? { difficulty: result.difficulty, mode, passed, xpAwarded } : {}),
        },
      ].slice(-MAX_GUEST_ATTEMPTS);

  let progress = snapshot.progress;
  if (result.difficulty && !progress.some((p) => p.lessonId === result.lessonId)) {
    progress = upsertProgress({ ...snapshot, progress }, { lessonId: result.lessonId, status: "in_progress", score: null, updatedAt: now.toISOString() });
  }
  if (result.completion) {
    progress = upsertProgress({ ...snapshot, progress }, {
      lessonId: result.lessonId,
      status: "completed",
      score: result.completion.score,
      updatedAt: now.toISOString(),
    });
  }
  progress = withLevels(progress, levels);
  const saved = writeGuest(storage, { progress, attempts, levels });
  return { saved, progress, xpAwarded, firstPass, totalXp: guestTotalXp(levels) };
};

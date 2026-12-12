import { mergeProgress, type GuestAttempt, type GuestSnapshot, type ProgressEntry, type ProgressStatus } from "@ielts/shared";

/** Guest progress and attempts on this device (AC15). Never holds tokens or secrets. */
export const GUEST_KEY = "ielts-guest-v1";
/** Old attempts are dropped first so the key never grows without bound (localStorage is about 5 MB). */
export const MAX_GUEST_ATTEMPTS = 100;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const emptySnapshot = (): GuestSnapshot => ({ progress: [], attempts: [] });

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
    return { progress, attempts };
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
}

/** AC15: stores one attempt (once per clientAttemptId) and, for a full run, completes the lesson keeping the best score. */
export const guestRecordResult = (
  storage: StorageLike,
  result: GuestResult,
  now: Date = new Date(),
): { saved: boolean; progress: ProgressEntry[] } => {
  const snapshot = readGuest(storage);
  const known = snapshot.attempts.some((a) => a.clientAttemptId === result.clientAttemptId);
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
        },
      ].slice(-MAX_GUEST_ATTEMPTS);
  const progress = result.completion
    ? upsertProgress(snapshot, {
        lessonId: result.lessonId,
        status: "completed",
        score: result.completion.score,
        updatedAt: now.toISOString(),
      })
    : snapshot.progress;
  const saved = writeGuest(storage, { progress, attempts });
  return { saved, progress };
};

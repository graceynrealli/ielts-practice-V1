import { mergeProgress, type GuestAttempt, type GuestSnapshot, type ProgressEntry, type ProgressStatus } from "@ielts/shared";
import type { KeyValueStore } from "./storage";

/** Guest progress and attempts on this device. Never holds tokens or secrets. */
export const GUEST_KEY = "ielts-guest-v1";
/** Old attempts are dropped first so the key never grows without bound. */
export const MAX_GUEST_ATTEMPTS = 100;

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
    return { progress, attempts };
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
}

/** Stores one attempt (once per clientAttemptId) and, for a full run, completes the lesson keeping the best score. */
export const guestRecordResult = async (
  store: KeyValueStore,
  result: GuestResult,
  now: Date = new Date(),
): Promise<{ saved: boolean; progress: ProgressEntry[] }> => {
  const snapshot = await readGuest(store);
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
  const saved = await writeGuest(store, { progress, attempts });
  return { saved, progress };
};

import { ApiError, guestTotalXp, mergeProgress, type AttemptCreate, type ProgressEntry, type ProgressUpdate } from "@ielts/shared";
import { COURSE_GUEST_KEY } from "./course-progress";
import { GUEST_KEY, guestEntries, readGuest } from "./local-store";
import { XP_CACHE_KEY } from "./me-data";
import type { KeyValueStore } from "./storage";
import { QUEUE_KEY, isRetryable } from "./sync-queue";

/** Which account the sync queue belongs to, so one person's waiting results never reach another account. */
export const QUEUE_OWNER_KEY = "ielts-sync-owner-v1";
/** Only the latest attempts of the guest are sent. */
export const MAX_MERGE_ATTEMPTS = 50;

export interface MergeApi {
  fetchProgress: () => Promise<ProgressEntry[]>;
  /** The server answers with the XP this call newly gave (guest levels, Q12); older senders may return nothing. */
  putProgress: (lessonId: string, update: ProgressUpdate) => Promise<{ xpAwarded?: number } | void>;
  postAttempt: (attempt: AttemptCreate) => Promise<void>;
}

export type MergeOutcome =
  | { status: "none" } // nothing on this device to merge
  | { status: "merged"; lessons: number; skipped: number; xp: number; guestXp: number } // guest data removed; skipped = lessons the server refused for good; xp = XP the server gave now, guestXp = what the device showed
  | { status: "failed" }; // guest data kept, retried on next open

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const hash32 = (text: string, seed: number): number => {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
};

/** The server wants a uuid. Keep a valid one; otherwise derive the same uuid-shaped id every time, so a retry cannot duplicate. */
export const stableAttemptId = (id: string): string => {
  if (UUID.test(id)) return id;
  const hex = [1, 2, 3, 4].map((n) => hash32(id, n * 2654435761).toString(16).padStart(8, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

const clampScore = (score: number): number => Math.max(0, Math.min(100, Math.round(score)));

const toUpdate = (entry: ProgressEntry): ProgressUpdate => {
  const update: ProgressUpdate = entry.score === null ? { status: entry.status } : { status: entry.status, score: clampScore(entry.score) };
  // Per-difficulty results go in one idempotent call; the server gives the XP (AC15, AC46), the client sends no XP.
  const levels = (entry.levels ?? []).map((l) => ({
    difficulty: l.difficulty,
    status: l.status,
    ...(l.bestScore !== null && l.bestScore !== undefined ? { score: clampScore(l.bestScore) } : {}),
  }));
  return levels.length > 0 ? { ...update, levels } : update;
};

/** 404 = lesson is not in the roadmap, other permanent 4xx = server will never accept it: skip, do not fail the merge. */
const isSkippable = (error: unknown): boolean => error instanceof ApiError && !isRetryable(error);

let inflight: Promise<MergeOutcome> | null = null;

export const clearGuest = async (store: KeyValueStore): Promise<void> => {
  try {
    await store.removeItem(GUEST_KEY);
  } catch {
    // Nothing more to do if storage refuses.
  }
};

/**
 * Merges guest progress into the account, sends the latest guest attempts, then clears the guest data.
 * The guest data is removed only when every step succeeded; on any error it stays and the next open retries.
 * Safe to repeat: progress only goes up and attempts carry a stable clientAttemptId.
 */
export const mergeGuestIntoAccount = (store: KeyValueStore, api: MergeApi): Promise<MergeOutcome> => {
  if (inflight) return inflight;
  const run = (async (): Promise<MergeOutcome> => {
    const guest = await readGuest(store);
    const entries = guestEntries(guest);
    if (entries.length === 0 && guest.attempts.length === 0) {
      await clearGuest(store); // damaged/empty leftovers
      return { status: "none" };
    }
    try {
      const remote = await api.fetchProgress();
      const { toUpload } = mergeProgress(entries, remote);
      const unknown = new Set<string>();
      let xp = 0;
      for (const entry of toUpload) {
        try {
          const put = await api.putProgress(entry.lessonId, toUpdate(entry));
          xp += put?.xpAwarded ?? 0;
        } catch (error) {
          if (!isSkippable(error)) throw error;
          unknown.add(entry.lessonId);
        }
      }
      const latest = [...guest.attempts].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-MAX_MERGE_ATTEMPTS);
      for (const attempt of latest) {
        if (unknown.has(attempt.lessonId)) continue;
        try {
          await api.postAttempt({
            lessonId: attempt.lessonId,
            clientAttemptId: stableAttemptId(attempt.clientAttemptId),
            score: clampScore(attempt.score),
            answers: attempt.answers,
            ...(attempt.difficulty ? { difficulty: attempt.difficulty } : {}),
            ...(attempt.mode ? { mode: attempt.mode } : {}),
            ...(attempt.passed !== undefined ? { passed: attempt.passed } : {}),
          });
        } catch (error) {
          if (!isSkippable(error)) throw error;
          unknown.add(attempt.lessonId);
        }
      }
      const lessons = new Set(entries.map((p) => p.lessonId).filter((id) => !unknown.has(id))).size;
      const guestXp = guestTotalXp(guest.levels ?? []);
      await clearGuest(store);
      return { status: "merged", lessons, skipped: unknown.size, xp, guestXp };
    } catch {
      return { status: "failed" };
    }
  })().finally(() => {
    inflight = null;
  });
  inflight = run;
  return run;
};

/** Back to an empty guest device (guest data, waiting jobs and their owner, remembered XP). */
export const clearDeviceData = async (store: KeyValueStore): Promise<void> => {
  for (const key of [GUEST_KEY, COURSE_GUEST_KEY, QUEUE_KEY, QUEUE_OWNER_KEY, XP_CACHE_KEY]) {
    try {
      await store.removeItem(key);
    } catch {
      // ignore
    }
  }
};

/**
 * Call once the signed-in user is known. Waiting jobs of another account, or with no known owner, are dropped
 * (they must never be sent as someone else's); the queue is tagged with this user.
 */
export const claimQueue = async (store: KeyValueStore, userId: string): Promise<void> => {
  try {
    const owner = await store.getItem(QUEUE_OWNER_KEY);
    if (owner === userId) return;
    await store.removeItem(QUEUE_KEY);
    await store.setItem(QUEUE_OWNER_KEY, userId);
  } catch {
    // ignore
  }
};

/**
 * One-time message after the merge. The server decides the XP (Q12), so when it differs from what the device
 * showed the learner is told the new number (R10).
 */
export const mergeNotice = (lessons: number, skipped = 0, xp?: { server: number; guest: number }): string => {
  let text = `Đã gộp tiến độ của bạn: ${lessons} bài.${skipped > 0 ? ` ${skipped} bài bị bỏ qua.` : ""}`;
  if (xp && (xp.server > 0 || xp.guest > 0)) {
    text += xp.server === xp.guest ? ` Bạn nhận +${xp.server} XP.` : ` XP do máy chủ tính: +${xp.server} XP (trên máy hiện ${xp.guest} XP).`;
  }
  return text;
};

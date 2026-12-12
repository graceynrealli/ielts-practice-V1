import { ApiError, guestTotalXp, mergeProgress, type AttemptCreate, type ProgressEntry, type ProgressUpdate } from "@ielts/shared";
import { GUEST_KEY, readGuest, type StorageLike } from "./local-store";
import { QUEUE_KEY, isRetryable } from "./sync-queue";
import { XP_TOTAL_KEY } from "./xp-total";

/** Which account the sync queue belongs to, so one person's waiting results never reach another account. */
export const QUEUE_OWNER_KEY = "ielts-sync-owner-v1";
/** AC11: only the latest attempts of the guest are sent. */
export const MAX_MERGE_ATTEMPTS = 50;
/** Fired on window after a merge changed server progress, so providers reload. */
export const PROGRESS_CHANGED_EVENT = "ielts-progress-changed";

export interface MergeApi {
  fetchProgress: () => Promise<ProgressEntry[]>;
  putProgress: (lessonId: string, update: ProgressUpdate) => Promise<void>;
  postAttempt: (attempt: AttemptCreate) => Promise<void>;
  /** Total XP of the account now; used to tell the learner how much the merge added (R10). Optional. */
  fetchTotalXp?: () => Promise<number>;
}

/** XP of the merge: what the device showed, and what the account really gained (null when it could not be read). */
export interface MergeXp {
  guest: number;
  gained: number | null;
}

export type MergeOutcome =
  | { status: "none" } // nothing on this device to merge
  | { status: "merged"; lessons: number; skipped: number; xp?: MergeXp } // AC12: guest data removed; skipped = lessons the server refused for good
  | { status: "failed" }; // AC13: guest data kept, retried on next open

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

/** Progress plus the per-level results (AC15, AC46): the server adds XP only for levels it has not passed yet. */
export const toUpdate = (entry: ProgressEntry): ProgressUpdate => {
  const update: ProgressUpdate =
    entry.score === null ? { status: entry.status } : { status: entry.status, score: Math.max(0, Math.min(100, Math.round(entry.score))) };
  if (entry.highestDifficulty) update.difficulty = entry.highestDifficulty;
  const levels = (entry.levels ?? []).slice(0, 3).map((l) => ({
    difficulty: l.difficulty,
    status: l.status,
    ...(l.bestScore == null ? {} : { score: Math.max(0, Math.min(100, Math.round(l.bestScore))) }),
  }));
  if (levels.length > 0) update.levels = levels;
  return update;
};

const readTotal = async (api: MergeApi): Promise<number | null> => {
  try {
    return api.fetchTotalXp ? await api.fetchTotalXp() : null;
  } catch {
    return null;
  }
};

/** 404 = lesson is not in the roadmap, other permanent 4xx = server will never accept it: skip, do not fail the merge. */
const isSkippable = (error: unknown): boolean => error instanceof ApiError && !isRetryable(error);

let inflight: Promise<MergeOutcome> | null = null;

/**
 * AC10-AC13. Merges guest progress into the account, sends the latest guest attempts, then clears the guest data.
 * The guest data is removed only when every step succeeded; on any error it stays and the next open retries.
 * Safe to repeat: progress only goes up and attempts carry a stable clientAttemptId.
 */
export const mergeGuestIntoAccount = (storage: StorageLike, api: MergeApi): Promise<MergeOutcome> => {
  if (inflight) return inflight;
  const run = (async (): Promise<MergeOutcome> => {
    const guest = readGuest(storage);
    const guestLevels = guest.levels ?? [];
    if (guest.progress.length === 0 && guest.attempts.length === 0 && guestLevels.length === 0) {
      clearGuest(storage); // damaged/empty leftovers
      return { status: "none" };
    }
    try {
      const remote = await api.fetchProgress();
      const before = await readTotal(api);
      const { toUpload } = mergeProgress(guest.progress, remote);
      const unknown = new Set<string>();
      for (const entry of toUpload) {
        try {
          await api.putProgress(entry.lessonId, toUpdate(entry));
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
            score: Math.max(0, Math.min(100, Math.round(attempt.score))),
            answers: attempt.answers,
            // After the PUT above, so the server already has the level: the attempt only adds history.
            ...(attempt.difficulty ? { difficulty: attempt.difficulty, mode: attempt.mode ?? "full", passed: attempt.passed ?? false } : {}),
          });
        } catch (error) {
          if (!isSkippable(error)) throw error;
          unknown.add(attempt.lessonId);
        }
      }
      const lessons = new Set(guest.progress.map((p) => p.lessonId).filter((id) => !unknown.has(id))).size;
      const guestXp = guestTotalXp(guestLevels);
      const after = guestXp > 0 ? await readTotal(api) : null;
      clearGuest(storage);
      const merged: MergeOutcome = { status: "merged", lessons, skipped: unknown.size };
      if (guestXp > 0) merged.xp = { guest: guestXp, gained: before !== null && after !== null ? after - before : null };
      return merged;
    } catch {
      return { status: "failed" };
    }
  })().finally(() => {
    inflight = null;
  });
  inflight = run;
  return run;
};

export const clearGuest = (storage: StorageLike): void => {
  try {
    storage.removeItem(GUEST_KEY);
  } catch {
    // Nothing more to do if storage refuses.
  }
};

/** AC14: back to an empty guest device (guest data, waiting jobs and their owner). */
export const clearDeviceData = (storage: StorageLike): void => {
  for (const key of [GUEST_KEY, QUEUE_KEY, QUEUE_OWNER_KEY, XP_TOTAL_KEY]) {
    try {
      storage.removeItem(key);
    } catch {
      // ignore
    }
  }
};

/**
 * Call once the signed-in user is known. Waiting jobs and the cached XP total of another account, or with no known owner, are dropped
 * (they must never be sent as someone else's); the queue is tagged with this user only when it is empty.
 */
export const claimQueue = (storage: StorageLike, userId: string): void => {
  try {
    const owner = storage.getItem(QUEUE_OWNER_KEY);
    if (owner === userId) return;
    storage.removeItem(QUEUE_KEY);
    storage.removeItem(XP_TOTAL_KEY); // the cached total belongs to the previous account
    storage.setItem(QUEUE_OWNER_KEY, userId);
  } catch {
    // ignore
  }
};

/** R10: the server decides the XP, so say so when its number differs from the one the device showed. */
export const mergeNotice = (lessons: number, skipped = 0, xp?: MergeXp): string => {
  const base = `Đã gộp tiến độ của bạn: ${lessons} bài.${skipped > 0 ? ` ${skipped} bài bị bỏ qua.` : ""}`;
  if (!xp || xp.gained === null) return base;
  if (xp.gained === xp.guest) return `${base} Đã cộng ${xp.gained} XP vào tài khoản.`;
  return `${base} Đã cộng ${xp.gained} XP vào tài khoản (trên máy bạn là ${xp.guest} XP; hệ thống tính theo cấu hình hiện tại và XP tài khoản đã có).`;
};

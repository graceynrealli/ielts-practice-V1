import { ApiError, type AttemptCreate, type ProgressUpdate } from "@ielts/shared";
import type { StorageLike } from "./local-store";
import type { XpReceipt } from "./xp-line";

/** Results of a signed-in learner that the server has not confirmed yet (AC16). */
export const QUEUE_KEY = "ielts-sync-queue-v1";

export interface SyncJob {
  /** Same id as `attempt.clientAttemptId`: the server and this queue both use it to ignore repeats. */
  clientAttemptId: string;
  attempt: AttemptCreate;
  /** Set for a full run: completes the lesson on the server. null for a retry. */
  progress: ProgressUpdate | null;
}

/** Resolves with the server's XP receipt, or null/undefined when the server sent none (an older API). */
export type SendJob = (job: SyncJob) => Promise<XpReceipt | null | undefined | void>;

export interface FlushResult {
  sent: number;
  /** Rejected for good (4xx other than 401/408/429): retrying cannot help, so the job is removed. */
  dropped: number;
  pending: number;
  /** XP receipts of the jobs sent in this flush, by clientAttemptId (AC38). */
  receipts: Record<string, XpReceipt>;
}

const isJob = (v: unknown): v is SyncJob =>
  typeof v === "object" && v !== null && typeof (v as { clientAttemptId?: unknown }).clientAttemptId === "string" &&
  typeof (v as { attempt?: unknown }).attempt === "object";

export const readQueue = (storage: StorageLike): SyncJob[] => {
  try {
    const raw = storage.getItem(QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isJob) : [];
  } catch {
    return [];
  }
};

const writeQueue = (storage: StorageLike, jobs: readonly SyncJob[]): boolean => {
  try {
    if (jobs.length === 0) storage.removeItem(QUEUE_KEY);
    else storage.setItem(QUEUE_KEY, JSON.stringify(jobs));
    return true;
  } catch {
    return false;
  }
};

/** Adds a job unless one with the same clientAttemptId is already waiting. false when it could not be stored. */
export const enqueue = (storage: StorageLike, job: SyncJob): boolean => {
  const jobs = readQueue(storage);
  if (jobs.some((j) => j.clientAttemptId === job.clientAttemptId)) return true;
  return writeQueue(storage, [...jobs, job]);
};

const remove = (storage: StorageLike, clientAttemptId: string): void => {
  writeQueue(storage, readQueue(storage).filter((j) => j.clientAttemptId !== clientAttemptId));
};

/** Network failure, 5xx, 401 (not signed in yet), 408, 429: keep the job and try again later. */
export const isRetryable = (error: unknown): boolean => {
  if (!(error instanceof ApiError)) return true;
  return error.status >= 500 || error.status === 401 || error.status === 408 || error.status === 429;
};

interface Running {
  promise: Promise<FlushResult>;
  /** Jobs this run looked at; a job enqueued later is not in it. */
  tried: Set<string>;
}

let inflight: Running | null = null;

const merge = (a: FlushResult, b: FlushResult): FlushResult => ({
  sent: a.sent + b.sent,
  dropped: a.dropped + b.dropped,
  pending: b.pending,
  receipts: { ...a.receipts, ...b.receipts },
});

/**
 * Sends waiting jobs oldest first. Stops at the first retryable error so order is kept and a dead
 * network is not hammered. Only one flush runs at a time, so one job is never sent twice at once.
 * A caller that joins a running flush waits for it, then flushes again if a job it did not see is waiting
 * (so a result saved while a flush was running still gets sent, and its receipt returned).
 */
export const flushQueue = async (storage: StorageLike, send: SendJob): Promise<FlushResult> => {
  if (inflight) {
    const prev = inflight;
    const first = await prev.promise;
    if (!readQueue(storage).some((j) => !prev.tried.has(j.clientAttemptId))) return first;
    return merge(first, await flushQueue(storage, send));
  }
  const tried = new Set<string>();
  const promise = (async (): Promise<FlushResult> => {
    let sent = 0;
    let dropped = 0;
    const receipts: Record<string, XpReceipt> = {};
    for (const job of readQueue(storage)) {
      tried.add(job.clientAttemptId);
      try {
        const receipt = await send(job);
        if (receipt) receipts[job.clientAttemptId] = receipt;
        sent += 1;
      } catch (error) {
        if (isRetryable(error)) break;
        dropped += 1;
      }
      remove(storage, job.clientAttemptId);
    }
    return { sent, dropped, pending: readQueue(storage).length, receipts };
  })().finally(() => {
    inflight = null;
  });
  inflight = { promise, tried };
  return promise;
};

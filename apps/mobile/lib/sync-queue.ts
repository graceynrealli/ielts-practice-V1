import { ApiError, type AttemptCreate, type AttemptCreated, type ProgressUpdate } from "@ielts/shared";
import type { KeyValueStore } from "./storage";

/** Results of a signed-in learner that the server has not confirmed yet. */
export const QUEUE_KEY = "ielts-sync-queue-v1";

export interface SyncJob {
  /** Same id as `attempt.clientAttemptId`: the server and this queue both use it to ignore repeats. */
  clientAttemptId: string;
  attempt: AttemptCreate;
  /**
   * Set for a full run that passed: completes the lesson on the server (with the difficulty). null otherwise.
   * Jobs queued before FEAT-014 have no difficulty on `attempt`; they are sent as they are (the server gives them no XP).
   */
  progress: ProgressUpdate | null;
}

/** Returns what the server answered to the attempt (XP and so on); older senders may return nothing. */
export type SendJob = (job: SyncJob) => Promise<AttemptCreated | void>;

export interface FlushResult {
  sent: number;
  /** Rejected for good (4xx other than 401/408/429): retrying cannot help, so the job is removed. */
  dropped: number;
  pending: number;
  /** What the server said for each job sent in this flush, by clientAttemptId (the result screen reads its XP here). */
  receipts?: Record<string, AttemptCreated>;
}

const isJob = (v: unknown): v is SyncJob =>
  typeof v === "object" && v !== null && typeof (v as { clientAttemptId?: unknown }).clientAttemptId === "string" &&
  typeof (v as { attempt?: unknown }).attempt === "object";

export const readQueue = async (store: KeyValueStore): Promise<SyncJob[]> => {
  try {
    const raw = await store.getItem(QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isJob) : [];
  } catch {
    return [];
  }
};

const writeQueue = async (store: KeyValueStore, jobs: readonly SyncJob[]): Promise<boolean> => {
  try {
    if (jobs.length === 0) await store.removeItem(QUEUE_KEY);
    else await store.setItem(QUEUE_KEY, JSON.stringify(jobs));
    return true;
  } catch {
    return false;
  }
};

/** Adds a job unless one with the same clientAttemptId is already waiting. false when it could not be stored. */
export const enqueue = async (store: KeyValueStore, job: SyncJob): Promise<boolean> => {
  const jobs = await readQueue(store);
  if (jobs.some((j) => j.clientAttemptId === job.clientAttemptId)) return true;
  return writeQueue(store, [...jobs, job]);
};

const remove = async (store: KeyValueStore, clientAttemptId: string): Promise<void> => {
  await writeQueue(store, (await readQueue(store)).filter((j) => j.clientAttemptId !== clientAttemptId));
};

/** Network failure, 5xx, 401 (not signed in yet), 408, 429: keep the job and try again later. */
export const isRetryable = (error: unknown): boolean => {
  if (!(error instanceof ApiError)) return true;
  return error.status >= 500 || error.status === 401 || error.status === 408 || error.status === 429;
};

let inflight: Promise<FlushResult> | null = null;

/**
 * Sends waiting jobs oldest first. Stops at the first retryable error so order is kept and a dead
 * network is not hammered. Only one flush runs at a time, so one job is never sent twice at once.
 */
export const flushQueue = (store: KeyValueStore, send: SendJob): Promise<FlushResult> => {
  if (inflight) return inflight;
  const run = (async (): Promise<FlushResult> => {
    let sent = 0;
    let dropped = 0;
    const receipts: Record<string, AttemptCreated> = {};
    for (const job of await readQueue(store)) {
      try {
        const created = await send(job);
        if (created) receipts[job.clientAttemptId] = created;
        sent += 1;
      } catch (error) {
        if (isRetryable(error)) break;
        dropped += 1;
      }
      await remove(store, job.clientAttemptId);
    }
    return { sent, dropped, pending: (await readQueue(store)).length, receipts };
  })().finally(() => {
    inflight = null;
  });
  inflight = run;
  return run;
};

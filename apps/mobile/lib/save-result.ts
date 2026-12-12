import { buildAnswers, canComplete, scoreOf, type PracticeResult, type ProgressUpdate } from "@ielts/shared";
import { guestMarkStarted, guestRecordResult, type GuestResult } from "./local-store";
import { claimQueue } from "./merge-guest";
import type { KeyValueStore } from "./storage";
import { enqueue, flushQueue, readQueue, type SendJob, type SyncJob } from "./sync-queue";

/**
 * idle: nothing to say. synced: the server has it. device: guest, kept on this device.
 * queued: signed in but not sent yet. failed: this device could not store it either.
 */
export type SaveStatus = "idle" | "synced" | "dropped" | "device" | "queued" | "failed";

export const SAVE_MESSAGES: Record<SaveStatus, string> = {
  idle: "",
  synced: "Đã lưu kết quả.",
  device: "Đã lưu trên máy. Đăng nhập để giữ tiến độ trên mọi thiết bị.",
  dropped: "Một kết quả không lưu được lên máy chủ.",
  queued: "Đã lưu trên máy, sẽ đồng bộ khi có mạng.",
  failed: "Chưa lưu được kết quả. Hãy giữ màn hình này mở rồi thử lại.",
};

export interface FinishInput {
  lessonId: string;
  clientAttemptId: string;
  /** null for an open-only lesson (no score). */
  score: number | null;
  answers: Record<string, unknown>;
  /** true for a full run (completes the lesson); false for a retry of wrong items. */
  completes: boolean;
}

/**
 * The save request for a finished run. Every run is saved as an attempt with its score, but only a full run
 * that reaches the pass mark completes the lesson (a failed run, or a retry of wrong items, never does).
 */
export const finishInputFor = (
  lessonId: string,
  clientAttemptId: string,
  run: { mode: "full" | "retry"; results: readonly PracticeResult[] },
): FinishInput => ({
  lessonId,
  clientAttemptId,
  score: scoreOf(run.results),
  answers: buildAnswers(run.results),
  completes: canComplete(run.mode, run.results),
});

export interface SaveDeps {
  store: KeyValueStore;
  signedIn: boolean;
  /** Signed-in account; the queue is claimed for it before anything is queued or sent. */
  userId?: string;
  send: SendJob;
}

/** After a flush: what is left decides the message. */
export const statusAfterFlush = (pending: number, sent: number, dropped = 0): SaveStatus =>
  dropped > 0 ? "dropped" : pending > 0 ? "queued" : sent > 0 ? "synced" : "idle";

/** Guest: write on the device. Signed in: queue first, then send, so a crash or lost network cannot lose the result. */
export const saveResult = async (deps: SaveDeps, input: FinishInput): Promise<SaveStatus> => {
  // An open-only lesson has no score; the API wants an integer, so its attempt carries 0.
  const attemptScore = input.score ?? 0;
  if (!deps.signedIn) {
    const result: GuestResult = {
      lessonId: input.lessonId,
      clientAttemptId: input.clientAttemptId,
      score: attemptScore,
      answers: input.answers,
      completion: input.completes ? { status: "completed", score: input.score } : null,
    };
    return (await guestRecordResult(deps.store, result)).saved ? "device" : "failed";
  }
  const progress: ProgressUpdate | null = input.completes
    ? input.score === null ? { status: "completed" } : { status: "completed", score: input.score }
    : null;
  const job: SyncJob = {
    clientAttemptId: input.clientAttemptId,
    attempt: { lessonId: input.lessonId, clientAttemptId: input.clientAttemptId, score: attemptScore, answers: input.answers },
    progress,
  };
  if (deps.userId) await claimQueue(deps.store, deps.userId);
  if (!(await enqueue(deps.store, job))) return "failed";
  const { sent, dropped, pending } = await flushQueue(deps.store, deps.send);
  return statusAfterFlush(pending, sent, dropped);
};

/** Marks the lesson "in_progress". Best effort; the server and the guest store both keep a completed lesson completed. */
export const markStarted = async (
  deps: SaveDeps & { putProgress: (lessonId: string, update: ProgressUpdate) => Promise<void> },
  lessonId: string,
): Promise<void> => {
  if (!deps.signedIn) {
    await guestMarkStarted(deps.store, lessonId);
    return;
  }
  try {
    await deps.putProgress(lessonId, { status: "in_progress" });
  } catch {
    // Finishing the lesson sets the status anyway.
  }
};

export const pendingCount = async (store: KeyValueStore): Promise<number> => (await readQueue(store)).length;

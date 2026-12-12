import {
  buildAnswers, canComplete, isPassed, scoreOf,
  type AttemptCreated, type Difficulty, type PracticeResult, type ProgressUpdate,
} from "@ielts/shared";
import { guestMarkStarted, guestRecordResult, type GuestResult } from "./local-store";
import { claimQueue } from "./merge-guest";
import type { KeyValueStore } from "./storage";
import { readCachedXpConfig } from "./xp-config";
import type { XpReceipt } from "./xp-view";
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
  /** FEAT-014: the difficulty that was run; absent only for callers that do not know it. */
  difficulty?: Difficulty;
  /** "full" or "retry" ("Làm lại câu sai": never changes a level or gives XP). */
  mode: "full" | "retry";
  /** Every gradable item right; an open-only difficulty has score 0 but passes. */
  passed: boolean;
}

/**
 * The save request for a finished run. Every run is saved as an attempt with its score, but only a full run
 * that reaches the pass mark completes the lesson (a failed run, or a retry of wrong items, never does).
 * `ctx` is set when the run was on one difficulty: `indexMap` makes the answer keys use the exercise index of the
 * whole lesson, not of the filtered list (AC26).
 */
export const finishInputFor = (
  lessonId: string,
  clientAttemptId: string,
  run: { mode: "full" | "retry"; results: readonly PracticeResult[] },
  ctx?: { difficulty: Difficulty; indexMap: readonly number[] },
): FinishInput => ({
  lessonId,
  clientAttemptId,
  score: scoreOf(run.results),
  answers: buildAnswers(run.results, ctx?.indexMap),
  completes: canComplete(run.mode, run.results),
  mode: run.mode,
  passed: isPassed(run.results),
  ...(ctx ? { difficulty: ctx.difficulty } : {}),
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

export interface SaveOutcome {
  status: SaveStatus;
  /** What the result screen shows as XP. */
  receipt: XpReceipt;
}

/** The server's answer to the attempt as a receipt; an old server (no `totalXp`, nothing awarded) says nothing about XP. */
export const receiptFromServer = (created: AttemptCreated | undefined, queued: boolean): XpReceipt => {
  if (created) {
    if (created.xpAwarded === 0 && !created.firstPass && created.totalXp === undefined) return { kind: "unknown" };
    return { kind: "got", xpAwarded: created.xpAwarded, firstPass: created.firstPass };
  }
  return queued ? { kind: "later" } : { kind: "unknown" };
};

/** Guest: write on the device. Signed in: queue first, then send, so a crash or lost network cannot lose the result. */
export const saveResult = async (deps: SaveDeps, input: FinishInput): Promise<SaveOutcome> => {
  // An open-only lesson has no score; the API wants an integer, so its attempt carries 0.
  const attemptScore = input.score ?? 0;
  if (!deps.signedIn) {
    const result: GuestResult = {
      lessonId: input.lessonId,
      clientAttemptId: input.clientAttemptId,
      score: attemptScore,
      answers: input.answers,
      completion: input.completes ? { status: "completed", score: input.score } : null,
      mode: input.mode,
      passed: input.passed,
      xpConfig: await readCachedXpConfig(deps.store),
      ...(input.difficulty ? { difficulty: input.difficulty } : {}),
    };
    const saved = await guestRecordResult(deps.store, result);
    if (!saved.saved) return { status: "failed", receipt: { kind: "unknown" } };
    const receipt: XpReceipt = input.difficulty
      ? { kind: "got", xpAwarded: saved.xpAwarded, firstPass: saved.firstPass }
      : { kind: "unknown" };
    return { status: "device", receipt };
  }
  const progress: ProgressUpdate | null = input.completes
    ? {
        status: "completed",
        ...(input.score === null ? {} : { score: input.score }),
        ...(input.difficulty ? { difficulty: input.difficulty } : {}),
      }
    : null;
  const job: SyncJob = {
    clientAttemptId: input.clientAttemptId,
    attempt: {
      lessonId: input.lessonId,
      clientAttemptId: input.clientAttemptId,
      score: attemptScore,
      answers: input.answers,
      mode: input.mode,
      passed: input.passed,
      ...(input.difficulty ? { difficulty: input.difficulty } : {}),
    },
    progress,
  };
  if (deps.userId) await claimQueue(deps.store, deps.userId);
  if (!(await enqueue(deps.store, job))) return { status: "failed", receipt: { kind: "unknown" } };
  // A flush already running may have read the queue before this job was added and return without it:
  // go again while it still waits and the last round made progress, so this result gets its own receipt.
  let sent = 0;
  let dropped = 0;
  let pending = 0;
  const receipts: Record<string, AttemptCreated> = {};
  for (;;) {
    const round = await flushQueue(deps.store, deps.send);
    sent += round.sent;
    dropped += round.dropped;
    pending = round.pending;
    Object.assign(receipts, round.receipts);
    const mine = receipts[input.clientAttemptId] !== undefined;
    if (mine || pending === 0 || round.sent + round.dropped === 0) break;
  }
  const status = statusAfterFlush(pending, sent, dropped);
  return { status, receipt: receiptFromServer(receipts[input.clientAttemptId], status === "queued") };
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

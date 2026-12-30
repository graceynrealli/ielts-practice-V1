"use client";

import { mergeProgress, type Difficulty, type ProgressEntry } from "@ielts/shared";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { syncAccount } from "../lib/account-sync";
import { flushAndRefresh } from "../lib/flush-and-refresh";
import { refreshActivity } from "../lib/use-activity";
import { PROGRESS_CHANGED_EVENT, claimQueue } from "../lib/merge-guest";
import { guestMarkStarted, guestRecordResult, readGuest, type GuestResult } from "../lib/local-store";
import { enqueue, readQueue, type SyncJob } from "../lib/sync-queue";
import { fetchSession, isSignedIn, loadProgress, markStartedOnline, sendSyncJob } from "../lib/session";
import { onSessionRecovered } from "../lib/session-recovery";
import { progressByLesson } from "../lib/tracks";
import type { XpReceipt } from "../lib/xp-line";
import { currentXpConfig } from "../lib/xp-config";

/**
 * idle: nothing to say. saving: sending now. synced: the server has it. device: guest, kept on this device.
 * queued: signed in but not sent yet (AC16). failed: this device could not store it either.
 */
export type SaveStatus = "idle" | "saving" | "synced" | "device" | "queued" | "failed";

export interface FinishInput {
  lessonId: string;
  clientAttemptId: string;
  score: number | null;
  answers: Record<string, unknown>;
  /** true for a full run (completes the lesson); false for a retry of wrong items (only adds an attempt). */
  completes: boolean;
  /** The level that was run (FEAT-014). */
  difficulty?: Difficulty;
  mode?: "full" | "retry";
  /** Passed by the client's rule; an open-only level has score 0 but still passes. */
  passed?: boolean;
}

interface ProgressState {
  ready: boolean;
  /** Where the progress came from: the account, or this device (guest or API down). null until loaded. */
  source: "server" | "device" | null;
  /** false only when really signed out (a signed-in learner with the API down is true). null until loaded. */
  signedIn: boolean | null;
  byLesson: Map<string, ProgressEntry>;
  /** XP receipts by clientAttemptId: from the server after sync, or from this device for a guest. */
  receipts: ReadonlyMap<string, XpReceipt>;
  saveStatus: SaveStatus;
  /** Jobs waiting for the server. */
  pending: number;
  markStarted: (lessonId: string) => Promise<void>;
  saveResult: (input: FinishInput) => Promise<void>;
  retrySync: () => Promise<void>;
}

const noop = async (): Promise<void> => undefined;

const ProgressContext = createContext<ProgressState>({
  ready: false, source: null, signedIn: null, byLesson: new Map(), receipts: new Map(), saveStatus: "idle", pending: 0,
  markStarted: noop, saveResult: noop, retrySync: noop,
});

const apply = (map: Map<string, ProgressEntry>, entry: ProgressEntry): Map<string, ProgressEntry> =>
  progressByLesson(mergeProgress([entry], [...map.values()]).merged);

export const ProgressProvider = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false);
  const [source, setSource] = useState<ProgressState["source"]>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [byLesson, setByLesson] = useState<Map<string, ProgressEntry>>(new Map());
  const [receipts, setReceipts] = useState<ReadonlyMap<string, XpReceipt>>(new Map());
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [pending, setPending] = useState(0);
  const alive = useRef(true);

  const show = useCallback((status: SaveStatus, count: number) => {
    if (!alive.current) return;
    setSaveStatus(status);
    setPending(count);
  }, []);

  const reload = useCallback(async () => {
    const server = await loadProgress().catch(() => null);
    if (!alive.current) return;
    // Guest (or API down): show what this device knows.
    const entries = server ?? readGuest(window.localStorage).progress;
    setByLesson(progressByLesson(entries));
    setSource(server ? "server" : "device");
    setSignedIn(server ? true : await isSignedIn());
    if (!alive.current) return;
    setReady(true);
  }, []);

  const flush = useCallback(async (): Promise<void> => {
    if (readQueue(window.localStorage).length === 0) return;
    if (!(await isSignedIn())) return;
    show("saving", readQueue(window.localStorage).length);
    const { sent, pending: left, receipts: got } = await flushAndRefresh(window.localStorage, sendSyncJob, refreshActivity);
    if (alive.current && Object.keys(got).length > 0) setReceipts((prev) => new Map([...prev, ...Object.entries(got)]));
    if (left > 0) show("queued", left);
    else {
      show(sent > 0 ? "synced" : "idle", 0);
      if (sent > 0) await reload();
    }
  }, [reload, show]);

  useEffect(() => {
    alive.current = true;
    const onOnline = () => { void flush(); }; // AC16: try again when the network comes back
    const onMerged = () => { void reload(); }; // AuthMenu merged guest data after sign-in
    let listening = false;
    // Signed in: claim the queue first (synchronously, before any flush), then merge guest data (AC13).
    const start = async () => {
      const me = await fetchSession().catch(() => null);
      if (!alive.current) return;
      if (me) {
        claimQueue(window.localStorage, me.id);
        window.addEventListener("online", onOnline);
        window.addEventListener(PROGRESS_CHANGED_EVENT, onMerged);
        listening = true;
        await syncAccount(me);
      } else {
        window.addEventListener("online", onOnline);
        window.addEventListener(PROGRESS_CHANGED_EVENT, onMerged);
        listening = true;
      }
      await reload();
      await flush(); // AC16: try again when the app is opened
    };
    void start();
    // The server was asleep at start-up: claim and merge what this device holds, then send what waited.
    const unsubscribe = onSessionRecovered(async () => {
      const me = await fetchSession().catch(() => null);
      if (!me || !alive.current) return;
      claimQueue(window.localStorage, me.id);
      await syncAccount(me);
      await flush();
    });
    return () => {
      unsubscribe();
      alive.current = false;
      if (listening) {
        window.removeEventListener("online", onOnline);
        window.removeEventListener(PROGRESS_CHANGED_EVENT, onMerged);
      }
    };
  }, [reload, flush]);

  const markStarted = useCallback(async (lessonId: string): Promise<void> => {
    const entry: ProgressEntry = { lessonId, status: "in_progress", score: null, updatedAt: new Date().toISOString() };
    setByLesson((prev) => apply(prev, entry));
    if (!(await isSignedIn())) {
      guestMarkStarted(window.localStorage, lessonId);
      return;
    }
    try {
      await markStartedOnline(lessonId);
    } catch {
      // Best effort: finishing the lesson sets the status anyway.
    }
  }, []);

  const saveResult = useCallback(async (input: FinishInput): Promise<void> => {
    const mode = input.mode ?? "full";
    const passed = input.passed ?? input.completes;
    const now = new Date().toISOString();
    if (input.completes || (input.difficulty && mode === "full")) {
      // Show the new state at once: the lesson is done on a pass, and the level card says Đạt / Chưa đạt (AC4, AC8).
      const entry: ProgressEntry = { lessonId: input.lessonId, status: input.completes ? "completed" : "in_progress", score: input.completes ? input.score : null, updatedAt: now };
      if (input.difficulty && mode === "full") {
        entry.levels = [{ difficulty: input.difficulty, status: passed ? "passed" : "attempted", bestScore: input.score ?? 0 }];
        if (passed) entry.highestDifficulty = input.difficulty;
      }
      setByLesson((prev) => apply(prev, entry));
    }
    // An open-only lesson has no score; the API wants an integer, so its attempt carries 0.
    const attemptScore = input.score ?? 0;
    if (!(await isSignedIn())) {
      const result: GuestResult = {
        lessonId: input.lessonId,
        clientAttemptId: input.clientAttemptId,
        score: attemptScore,
        answers: input.answers,
        completion: input.completes ? { status: "completed", score: input.score } : null,
        ...(input.difficulty ? { difficulty: input.difficulty, mode, passed, xpConfig: currentXpConfig(window.localStorage) } : {}),
      };
      const saved = guestRecordResult(window.localStorage, result);
      if (saved.saved && input.difficulty && alive.current) {
        const receipt: XpReceipt = { xpAwarded: saved.xpAwarded, firstPass: saved.firstPass, totalXp: saved.totalXp };
        setReceipts((prev) => new Map([...prev, [input.clientAttemptId, receipt]]));
      }
      show(saved.saved ? "device" : "failed", 0);
      return;
    }
    const job: SyncJob = {
      clientAttemptId: input.clientAttemptId,
      attempt: {
        lessonId: input.lessonId,
        clientAttemptId: input.clientAttemptId,
        score: attemptScore,
        answers: input.answers,
        ...(input.difficulty ? { difficulty: input.difficulty, mode, passed } : {}),
      },
      progress: input.completes
        ? {
            status: "completed",
            ...(input.score === null ? {} : { score: input.score }),
            ...(input.difficulty ? { difficulty: input.difficulty } : {}),
          }
        : null,
    };
    // Store first, then send: a crash or lost network between the two cannot lose the result.
    if (!enqueue(window.localStorage, job)) {
      show("failed", 0);
      return;
    }
    show("saving", readQueue(window.localStorage).length);
    await flush();
  }, [flush, show]);

  const value = useMemo<ProgressState>(
    () => ({ ready, source, signedIn, byLesson, receipts, saveStatus, pending, markStarted, saveResult, retrySync: flush }),
    [ready, source, signedIn, byLesson, receipts, saveStatus, pending, markStarted, saveResult, flush],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
};

export const useProgress = (): ProgressState => useContext(ProgressContext);

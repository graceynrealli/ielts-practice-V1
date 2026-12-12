"use client";

import { mergeProgress, type ProgressEntry } from "@ielts/shared";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { syncAccount } from "../lib/account-sync";
import { PROGRESS_CHANGED_EVENT, claimQueue } from "../lib/merge-guest";
import { guestMarkStarted, guestRecordResult, readGuest, type GuestResult } from "../lib/local-store";
import { flushQueue, enqueue, readQueue, type SyncJob } from "../lib/sync-queue";
import { fetchSession, isSignedIn, loadProgress, markStartedOnline, sendSyncJob } from "../lib/session";
import { progressByLesson } from "../lib/tracks";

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
}

interface ProgressState {
  ready: boolean;
  /** Where the progress came from: the account, or this device (guest or API down). null until loaded. */
  source: "server" | "device" | null;
  byLesson: Map<string, ProgressEntry>;
  saveStatus: SaveStatus;
  /** Jobs waiting for the server. */
  pending: number;
  markStarted: (lessonId: string) => Promise<void>;
  saveResult: (input: FinishInput) => Promise<void>;
  retrySync: () => Promise<void>;
}

const noop = async (): Promise<void> => undefined;

const ProgressContext = createContext<ProgressState>({
  ready: false, source: null, byLesson: new Map(), saveStatus: "idle", pending: 0,
  markStarted: noop, saveResult: noop, retrySync: noop,
});

const apply = (map: Map<string, ProgressEntry>, entry: ProgressEntry): Map<string, ProgressEntry> =>
  progressByLesson(mergeProgress([entry], [...map.values()]).merged);

export const ProgressProvider = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false);
  const [source, setSource] = useState<ProgressState["source"]>(null);
  const [byLesson, setByLesson] = useState<Map<string, ProgressEntry>>(new Map());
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
    setReady(true);
  }, []);

  const flush = useCallback(async (): Promise<void> => {
    if (readQueue(window.localStorage).length === 0) return;
    if (!(await isSignedIn())) return;
    show("saving", readQueue(window.localStorage).length);
    const { sent, pending: left } = await flushQueue(window.localStorage, sendSyncJob);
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
    return () => {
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
    if (input.completes) {
      setByLesson((prev) =>
        apply(prev, { lessonId: input.lessonId, status: "completed", score: input.score, updatedAt: new Date().toISOString() }));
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
      };
      show(guestRecordResult(window.localStorage, result).saved ? "device" : "failed", 0);
      return;
    }
    const job: SyncJob = {
      clientAttemptId: input.clientAttemptId,
      attempt: { lessonId: input.lessonId, clientAttemptId: input.clientAttemptId, score: attemptScore, answers: input.answers },
      progress: input.completes
        ? input.score === null ? { status: "completed" } : { status: "completed", score: input.score }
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
    () => ({ ready, source, byLesson, saveStatus, pending, markStarted, saveResult, retrySync: flush }),
    [ready, source, byLesson, saveStatus, pending, markStarted, saveResult, flush],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
};

export const useProgress = (): ProgressState => useContext(ProgressContext);

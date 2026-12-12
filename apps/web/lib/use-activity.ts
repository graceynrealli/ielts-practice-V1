"use client";

import { computeStreak, HISTORY_LIMIT, VN_TZ_OFFSET_MINUTES } from "@ielts/shared";
import { useEffect, useSyncExternalStore } from "react";
import { readGuest } from "./local-store";
import { PROGRESS_CHANGED_EVENT } from "./merge-guest";
import { fetchAttempts, fetchStats, isSignedIn } from "./session";

export interface Activity {
  /** false until the first answer (server or device) is in. */
  ready: boolean;
  signedIn: boolean;
  /** Current streak in days; null when it could not be loaded. */
  streak: number | null;
  /** Total attempts; null when unknown. */
  attemptsCount: number | null;
  /** ISO dates of recent attempts; null when unknown (the week and daily goal are then left out). */
  attemptDates: readonly string[] | null;
}

const EMPTY: Activity = { ready: false, signedIn: false, streak: null, attemptsCount: null, attemptDates: null };

const load = async (): Promise<Activity> => {
  const signedIn = await isSignedIn().catch(() => false);
  if (!signedIn) {
    const dates = readGuest(window.localStorage).attempts.map((a) => a.createdAt);
    return {
      ready: true,
      signedIn: false,
      streak: computeStreak(dates, new Date(), VN_TZ_OFFSET_MINUTES).currentStreakDays,
      attemptsCount: dates.length,
      attemptDates: dates,
    };
  }
  const [stats, attempts] = await Promise.all([
    fetchStats(VN_TZ_OFFSET_MINUTES).catch(() => null),
    fetchAttempts(HISTORY_LIMIT).catch(() => null),
  ]);
  return {
    ready: true,
    signedIn: true,
    streak: stats ? stats.currentStreakDays : null,
    attemptsCount: stats ? stats.attemptsCount : null,
    attemptDates: attempts ? attempts.map((a) => a.createdAt) : null,
  };
};

/**
 * One shared source for HeaderStats, the roadmap rail and the "Của tôi" page: one session/stats/attempts
 * fetch per refresh, however many components read it. A refresh asked for while one is running runs once more after it.
 */
export const createActivityStore = (fetchActivity: () => Promise<Activity>) => {
  let state: Activity = EMPTY;
  let running = false;
  let again = false;
  const listeners = new Set<() => void>();

  const refresh = async (): Promise<void> => {
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      do {
        again = false;
        state = await fetchActivity();
        listeners.forEach((l) => l());
      } while (again);
    } finally {
      running = false;
    }
  };

  return {
    getState: (): Activity => state,
    refresh,
    /** Loads once if nothing has been loaded or requested yet. */
    ensureLoaded: (): void => {
      if (!state.ready && !running) void refresh();
    },
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

const store = createActivityStore(load);
let wired = false;

/**
 * Streak and recent attempts. Signed in: from the API. Guest: computed from this device with the same
 * function as the server. Pass `refreshKey` from ONE place (the header passes the pathname) to reload on
 * navigation; sign-in, sign-out and finishing practice reload through PROGRESS_CHANGED_EVENT.
 */
export const useActivity = (refreshKey?: string): Activity => {
  useEffect(() => {
    // One listener for the whole app, so one event gives one refresh.
    if (wired) return;
    wired = true;
    window.addEventListener(PROGRESS_CHANGED_EVENT, () => void store.refresh());
  }, []);

  useEffect(() => {
    if (refreshKey === undefined) store.ensureLoaded();
    else void store.refresh();
  }, [refreshKey]);

  return useSyncExternalStore(store.subscribe, store.getState, () => EMPTY);
};

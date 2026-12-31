"use client";

import { computeStreak, guestXpByDifficulty, HISTORY_LIMIT, VN_TZ_OFFSET_MINUTES, type XpValues } from "@ielts/shared";
import { useEffect, useSyncExternalStore } from "react";
import { readGuest } from "./local-store";
import { cacheTotalXp, readCachedTotalXp } from "./xp-total";
import { forgetMyData } from "./me-cache";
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
  /** Total XP: the account's (or the last known one when offline), or the guest's on this device. null when unknown. */
  totalXp: number | null;
  /** XP received per difficulty; null when unknown. */
  xpByDifficulty: XpValues | null;
  /** XP from games, part of totalXp; absent for a guest or an API that does not send it. */
  gameXp?: number | undefined;
}

const EMPTY: Activity = { ready: false, signedIn: false, streak: null, attemptsCount: null, attemptDates: null, totalXp: null, xpByDifficulty: null };

const load = async (): Promise<Activity> => {
  const signedIn = await isSignedIn().catch(() => false);
  if (!signedIn) {
    const snapshot = readGuest(window.localStorage);
    const dates = snapshot.attempts.map((a) => a.createdAt);
    const byDifficulty = guestXpByDifficulty(snapshot.levels ?? []);
    return {
      totalXp: byDifficulty.easy + byDifficulty.medium + byDifficulty.hard,
      xpByDifficulty: byDifficulty,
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
  if (stats && stats.totalXp !== null) cacheTotalXp(window.localStorage, stats.totalXp);
  return {
    totalXp: stats ? stats.totalXp : readCachedTotalXp(window.localStorage), // stats answered without XP (old API): unknown
    xpByDifficulty: stats ? stats.xpByDifficulty ?? null : null,
    gameXp: stats?.gameXp,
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
    /** Shows a value right away (e.g. the total XP from a save response) without waiting for the next refresh. */
    patch: (change: Partial<Activity>): void => {
      state = { ...state, ...change };
      listeners.forEach((l) => l());
    },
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

/** Navigating between pages must not refetch stats and attempts every time: reuse a result younger than this. */
const ACTIVITY_FRESH_MS = 30_000;
let lastLoadedAt = 0;

const store = createActivityStore(async () => {
  const activity = await load();
  lastLoadedAt = Date.now();
  return activity;
});

/** AC43: the chip changes at once after a pass, from `totalXp` in the save response. */
export const reportTotalXp = (totalXp: number): void => {
  if (store.getState().ready) store.patch({ totalXp });
};
/** Something changed: loads the numbers again. Asked during a load, it loads once more afterwards. */
export const refreshActivity = (): void => {
  forgetMyData();
  void store.refresh();
};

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
    else if (!store.getState().ready || Date.now() - lastLoadedAt > ACTIVITY_FRESH_MS) void store.refresh();
  }, [refreshKey]);

  return useSyncExternalStore(store.subscribe, store.getState, () => EMPTY);
};

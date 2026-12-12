"use client";

import { computeStreak, HISTORY_LIMIT, VN_TZ_OFFSET_MINUTES } from "@ielts/shared";
import { useEffect, useState } from "react";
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

/**
 * Streak and recent attempts. Signed in: from the API. Guest: computed from this device with the same
 * function as the server. `refreshKey` reloads (for example on navigation); sign-in, sign-out and
 * finishing a lesson also reload through PROGRESS_CHANGED_EVENT.
 */
export const useActivity = (refreshKey = ""): Activity => {
  const [activity, setActivity] = useState<Activity>(EMPTY);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const onChanged = () => setRound((n) => n + 1);
    window.addEventListener(PROGRESS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(PROGRESS_CHANGED_EVENT, onChanged);
  }, []);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      const signedIn = await isSignedIn().catch(() => false);
      if (!alive) return;
      if (!signedIn) {
        const dates = readGuest(window.localStorage).attempts.map((a) => a.createdAt);
        setActivity({
          ready: true,
          signedIn: false,
          streak: computeStreak(dates, new Date(), VN_TZ_OFFSET_MINUTES).currentStreakDays,
          attemptsCount: dates.length,
          attemptDates: dates,
        });
        return;
      }
      const [stats, attempts] = await Promise.all([
        fetchStats(VN_TZ_OFFSET_MINUTES).catch(() => null),
        fetchAttempts(HISTORY_LIMIT).catch(() => null),
      ]);
      if (!alive) return;
      setActivity({
        ready: true,
        signedIn: true,
        streak: stats ? stats.currentStreakDays : null,
        attemptsCount: stats ? stats.attemptsCount : null,
        attemptDates: attempts ? attempts.map((a) => a.createdAt) : null,
      });
    };
    void run();
    return () => {
      alive = false;
    };
  }, [refreshKey, round]);

  return activity;
};

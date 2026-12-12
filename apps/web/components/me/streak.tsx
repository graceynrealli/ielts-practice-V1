"use client";

import { computeStreak, type GuestAttempt } from "@ielts/shared";
import { useEffect, useState } from "react";
import { streakLabel, VN_TZ_OFFSET_MINUTES } from "../../lib/me-data";
import { fetchStats } from "../../lib/session";

/**
 * AC8: signed in reads GET /me/stats; a guest computes it from local attempts (same function as the server).
 * Hidden while loading, on error (the streak is optional) and when there is no streak.
 */
export const Streak = ({ source, guestAttempts }: { source: "server" | "local" | null; guestAttempts: readonly GuestAttempt[] }) => {
  const [serverDays, setServerDays] = useState<number | null>(null);

  useEffect(() => {
    if (source !== "server") return;
    let alive = true;
    fetchStats(VN_TZ_OFFSET_MINUTES).then(
      (s) => alive && setServerDays(s.currentStreakDays),
      () => alive && setServerDays(null),
    );
    return () => {
      alive = false;
    };
  }, [source]);

  const days =
    source === "local"
      ? computeStreak(guestAttempts.map((a) => a.createdAt), new Date(), VN_TZ_OFFSET_MINUTES).currentStreakDays
      : serverDays;
  const label = days === null ? null : streakLabel(days);
  if (!label) return null;
  return (
    <p className="me-card" role="status">
      <strong>{label}</strong>
    </p>
  );
};

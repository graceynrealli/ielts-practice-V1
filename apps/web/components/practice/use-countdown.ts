"use client";

import { useEffect, useRef, useState } from "react";

/** Interval of the clock check. The deadline is a timestamp, so a slow tick never loses time. */
const TICK_MS = 200;

/** Whole seconds left until `deadline` (rounded up, never negative). */
export const remainingSeconds = (deadline: number, now: number): number =>
  Math.max(0, Math.ceil((deadline - now) / 1000));

/** Share of the time still left, 0..1. */
export const remainingFraction = (remaining: number, limit: number): number =>
  limit <= 0 ? 0 : Math.min(1, Math.max(0, remaining / limit));

/** Level of urgency: "low" at 5 seconds or less, "warn" at 10 or less. */
export type Urgency = "ok" | "warn" | "low";
export const urgencyOf = (remaining: number): Urgency => (remaining <= 5 ? "low" : remaining <= 10 ? "warn" : "ok");

/** Text for the polite live region. It only changes at 10s and 5s, so it is not read every second. */
export const announcementFor = (remaining: number): string =>
  remaining <= 0 ? "" : remaining <= 5 ? "Còn 5 giây" : remaining <= 10 ? "Còn 10 giây" : "";

interface Options {
  /** Seconds allowed, or null for no timer. */
  limit: number | null;
  /** The timer only runs while true (a question is on screen and not yet checked). */
  active: boolean;
  /** A new key restarts the clock (new item, new round). */
  resetKey: string;
  onExpire: () => void;
}

/** Counts down from `limit` seconds while `active`. Returns seconds left, or null when there is no timer. */
export const useCountdown = ({ limit, active, resetKey, onExpire }: Options): number | null => {
  // The value is tagged with the key it belongs to, so a new item never renders the previous remaining.
  const tag = `${resetKey}|${limit ?? "none"}`;
  const [tick, setTick] = useState<{ tag: string; value: number } | null>(null);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    if (limit === null || !active) return;
    const deadline = Date.now() + limit * 1000;
    let fired = false;
    const id = setInterval(() => {
      const left = remainingSeconds(deadline, Date.now());
      setTick({ tag, value: left });
      if (left === 0 && !fired) {
        fired = true;
        clearInterval(id);
        expire.current();
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [limit, active, tag]);

  if (limit === null) return null;
  return tick !== null && tick.tag === tag ? tick.value : limit;
};

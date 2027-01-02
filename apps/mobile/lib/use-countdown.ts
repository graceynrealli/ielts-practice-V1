import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { hasExpired, nextAnnouncement, remainingFraction, remainingSeconds, type Milestone } from "../components/practice/countdown";

export interface CountdownOptions {
  /** Seconds allowed for this item; null = no timer (open items). */
  limit: number | null;
  /** A new key restarts the clock (a new item, a new round). */
  resetKey: string;
  /** false while the item is checked or an intro is shown: the clock is stopped. */
  running: boolean;
  /** Called once when the deadline passes. */
  onExpire: () => void;
}

export interface CountdownValue {
  seconds: number;
  /** 1 at the start, 0 at the deadline. */
  fraction: number;
}

/** A Date.now deadline polled every 200 ms (immune to drift and to a throttled interval), cleared on unmount. */
export function useCountdown({ limit, resetKey, running, onExpire }: CountdownOptions): CountdownValue {
  const key = `${resetKey}|${limit}`;
  const [tracked, setTracked] = useState<{ key: string; value: CountdownValue }>({ key, value: { seconds: limit ?? 0, fraction: 1 } });
  // A new item or limit starts full on the very first render, never one frame of the previous item's value.
  const value: CountdownValue = tracked.key === key ? tracked.value : { seconds: limit ?? 0, fraction: 1 };
  const expire = useRef(onExpire);
  expire.current = onExpire;
  /** What was left when the clock last stopped: the same key resumes from there instead of starting over. */
  const left = useRef<{ key: string; ms: number } | null>(null);

  useEffect(() => {
    if (limit === null || !running) return;
    const now = Date.now();
    const deadline = now + (left.current?.key === key ? left.current.ms : limit * 1000);
    const announced: Milestone[] = [];
    setTracked({ key, value: { seconds: remainingSeconds(deadline, now), fraction: remainingFraction(deadline, now, limit) } });
    const id = setInterval(() => {
      const now = Date.now();
      const seconds = remainingSeconds(deadline, now);
      setTracked({ key, value: { seconds, fraction: remainingFraction(deadline, now, limit) } });
      const due = nextAnnouncement(seconds, announced);
      if (due) {
        announced.push(due.milestone);
        AccessibilityInfo.announceForAccessibility(due.message);
      }
      if (hasExpired(deadline, now)) {
        clearInterval(id);
        expire.current();
      }
    }, 200);
    return () => {
      clearInterval(id);
      left.current = { key, ms: Math.max(0, deadline - Date.now()) };
    };
  }, [limit, running, resetKey, key]);

  return value;
}

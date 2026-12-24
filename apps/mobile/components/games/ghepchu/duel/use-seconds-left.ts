import { secondsLeft } from "@ielts/shared";
import { useEffect, useState } from "react";

const TICK_MS = 200;

/** Seconds to a deadline by the server's clock: a phone's own clock is often off. */
export function useSecondsLeft(deadlineAt: string, clockOffset: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  // `now` can be older than the newest clock offset until the next tick.
  return secondsLeft(deadlineAt, clockOffset, Math.max(now, Date.now()));
}

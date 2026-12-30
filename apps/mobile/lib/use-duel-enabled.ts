import type { DuelConfig } from "@ielts/shared";
import { useEffect, useRef, useState } from "react";

import { duelApi } from "./duel-api";

export type DuelAvailability = { kind: "loading" } | { kind: "on"; games: DuelConfig["games"] } | { kind: "off" } | { kind: "unreachable"; error: unknown };

const FIRST_RETRY_MS = 3_000;
const MAX_RETRY_MS = 30_000;

/**
 * Whether the online duel is switched on. Only "no" from the API (or a 404) means off: an API that
 * cannot be reached, say while it wakes up, is asked again until it answers.
 */
export function useDuelEnabled(userId: string | null): { availability: DuelAvailability; retry: () => void } {
  const [availability, setAvailability] = useState<DuelAvailability>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const askedFor = useRef<string | null>(null);

  useEffect(() => {
    if (askedFor.current !== userId) setAvailability({ kind: "loading" });
    askedFor.current = userId;
    if (userId === null) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wait = FIRST_RETRY_MS;
    const ask = (): void => {
      duelApi.enabled().then(
        // `games.ghepchu` is the master switch: with it off no duel is on.
        (games) => { if (alive) setAvailability(games.ghepchu ? { kind: "on", games } : { kind: "off" }); },
        (error: unknown) => {
          if (!alive) return;
          if ((error as { status?: unknown } | null)?.status === 404) return setAvailability({ kind: "off" });
          setAvailability({ kind: "unreachable", error });
          timer = setTimeout(ask, wait);
          wait = Math.min(MAX_RETRY_MS, wait * 2);
        },
      );
    };
    ask();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [userId, attempt]);

  return {
    availability,
    retry: () => {
      setAvailability({ kind: "loading" });
      setAttempt((n) => n + 1);
    },
  };
}

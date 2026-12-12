"use client";

import type { AttemptSummary, GuestAttempt, ProgressEntry } from "@ielts/shared";
import { useCallback, useEffect, useState } from "react";
import { chooseSource, guestAttemptsToSummaries, HISTORY_LIMIT } from "../../lib/me-data";
import { readGuest } from "../../lib/local-store";
import { PROGRESS_CHANGED_EVENT } from "../../lib/merge-guest";
import { fetchAttempts, fetchProgressStrict, isSignedIn } from "../../lib/session";

export type Block<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

export interface MeData {
  source: "server" | "local" | null;
  progress: Block<ProgressEntry[]>;
  attempts: Block<AttemptSummary[]>;
  /** Raw guest attempts (the streak is computed from them for a guest). */
  guestAttempts: GuestAttempt[];
  reload: () => void;
}

/** Each block loads and fails on its own (spec section 6). */
export const useMeData = (): MeData => {
  const [source, setSource] = useState<MeData["source"]>(null);
  const [progress, setProgress] = useState<Block<ProgressEntry[]>>({ status: "loading" });
  const [attempts, setAttempts] = useState<Block<AttemptSummary[]>>({ status: "loading" });
  const [guestAttempts, setGuestAttempts] = useState<GuestAttempt[]>([]);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      const chosen = chooseSource(await isSignedIn());
      if (!alive) return;
      setSource(chosen);
      if (chosen === "local") {
        const snapshot = readGuest(window.localStorage);
        setGuestAttempts(snapshot.attempts);
        setProgress({ status: "ready", data: snapshot.progress });
        setAttempts({ status: "ready", data: guestAttemptsToSummaries(snapshot.attempts) });
        return;
      }
      setGuestAttempts([]);
      fetchProgressStrict().then(
        (data) => alive && setProgress({ status: "ready", data }),
        () => alive && setProgress({ status: "error" }),
      );
      fetchAttempts(HISTORY_LIMIT).then(
        (data) => alive && setAttempts({ status: "ready", data }),
        () => alive && setAttempts({ status: "error" }),
      );
    };
    void run();
    const onChanged = () => setRound((n) => n + 1);
    window.addEventListener(PROGRESS_CHANGED_EVENT, onChanged);
    return () => {
      alive = false;
      window.removeEventListener(PROGRESS_CHANGED_EVENT, onChanged);
    };
  }, [round]);

  const reload = useCallback(() => {
    setProgress({ status: "loading" });
    setAttempts({ status: "loading" });
    setRound((n) => n + 1);
  }, []);

  return { source, progress, attempts, guestAttempts, reload };
};

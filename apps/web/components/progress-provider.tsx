"use client";

import type { ProgressEntry } from "@ielts/shared";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadProgress } from "../lib/session";
import { progressByLesson } from "../lib/tracks";

type ProgressState = { ready: boolean; byLesson: Map<string, ProgressEntry> };

const ProgressContext = createContext<ProgressState>({ ready: false, byLesson: new Map() });

export const ProgressProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<ProgressState>({ ready: false, byLesson: new Map() });

  useEffect(() => {
    let cancelled = false;
    loadProgress()
      .then((entries) => {
        if (!cancelled) setState({ ready: true, byLesson: progressByLesson(entries ?? []) });
      })
      .catch(() => {
        if (!cancelled) setState({ ready: true, byLesson: new Map() });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <ProgressContext.Provider value={state}>{children}</ProgressContext.Provider>;
};

export const useProgress = (): ProgressState => useContext(ProgressContext);

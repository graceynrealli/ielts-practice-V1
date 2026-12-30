"use client";

import { useEffect, useState } from "react";

const TICK_MS = 200;

/** The device clock, refreshed often enough for a countdown in seconds. */
export const useNow = (): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
};

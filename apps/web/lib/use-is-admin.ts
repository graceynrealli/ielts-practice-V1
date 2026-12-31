"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminApi } from "./admin-api";
import { onSessionRecovered } from "./session-recovery";

/** True for a signed-in user who has at least one admin permission. */
export const useIsAdmin = (): boolean => {
  const [allowed, setAllowed] = useState(false);
  const failed = useRef(false);
  const path = usePathname();

  const load = useCallback(() => {
    failed.current = false;
    adminApi.permissions().then(
      (p) => setAllowed(p.length > 0),
      () => {
        failed.current = true;
        setAllowed(false);
      },
    );
  }, []);

  useEffect(() => {
    load();
    return onSessionRecovered(load);
  }, [load]);

  // The header stays across pages, so a failed answer is asked for again on the next one.
  useEffect(() => {
    if (failed.current) load();
  }, [path, load]);

  return allowed;
};

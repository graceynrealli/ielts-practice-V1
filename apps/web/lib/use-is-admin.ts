"use client";

import { useEffect, useState } from "react";
import { adminApi } from "./admin-api";
import { onSessionRecovered } from "./session-recovery";

/** True for a signed-in user who has at least one admin permission. */
export const useIsAdmin = (): boolean => {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const load = () => {
      adminApi.permissions().then((p) => setAllowed(p.length > 0)).catch(() => setAllowed(false));
    };
    load();
    return onSessionRecovered(load);
  }, []);
  return allowed;
};

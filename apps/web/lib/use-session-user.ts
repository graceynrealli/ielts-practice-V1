"use client";

import type { Me } from "@ielts/shared";
import { useEffect, useState } from "react";
import { fetchSession } from "./session";
import { onSessionRecovered } from "./session-recovery";

/** The signed-in learner; null for a guest and while the session is not known yet. */
export const useSessionUser = (): Me | null => {
  const [user, setUser] = useState<Me | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => {
      fetchSession()
        .then((me) => {
          if (alive) setUser(me);
        })
        .catch(() => undefined); // SessionGuard keeps asking and reports the recovery
    };
    load();
    const unsubscribe = onSessionRecovered(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  return user;
};

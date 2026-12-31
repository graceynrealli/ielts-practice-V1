"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SESSION_EXPIRED_EVENT, SESSION_RECOVERED_EVENT, isPublicPath, welcomeHref } from "../lib/gate";
import { PROGRESS_CHANGED_EVENT } from "../lib/merge-guest";
import { fetchSession, onSignedOutElsewhere } from "../lib/session";
import { createSessionRecovery } from "../lib/session-recovery";

const toWelcome = () => window.location.replace(welcomeHref(window.location.pathname, window.location.search));

/**
 * Second half of the login gate (T015-1). The middleware only sees that a marker cookie exists;
 * this checks the session once per page load and reacts when an API call reports it expired (AC4).
 * While the server cannot answer it keeps asking, then tells the screens to load again.
 * Results waiting in the sync queue stay on the device, so nothing is lost.
 */
export const SessionGuard = () => {
  const pathname = usePathname() ?? "";
  const isPublic = isPublicPath(pathname);

  useEffect(() => {
    if (isPublic) return;
    const recovery = createSessionRecovery({
      check: fetchSession,
      onRecovered: () => {
        window.dispatchEvent(new Event(SESSION_RECOVERED_EVENT));
        window.dispatchEvent(new Event(PROGRESS_CHANGED_EVENT)); // progress, XP and streak load again
      },
      onSignedOut: toWelcome,
    });
    const retry = () => {
      if (document.visibilityState === "visible") void recovery.retry();
    };
    void recovery.run(); // meanwhile results waiting in the sync queue stay on the device
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      recovery.stop();
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [isPublic]);

  useEffect(() => {
    if (isPublic) return;
    window.addEventListener(SESSION_EXPIRED_EVENT, toWelcome);
    const unsubscribe = onSignedOutElsewhere(toWelcome);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, toWelcome);
      unsubscribe();
    };
  }, [isPublic]);

  return null;
};

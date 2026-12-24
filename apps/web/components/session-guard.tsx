"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SESSION_EXPIRED_EVENT, isPublicPath, welcomeHref } from "../lib/gate";
import { fetchSession } from "../lib/session";

const toWelcome = () => window.location.replace(welcomeHref(window.location.pathname, window.location.search));

/**
 * Second half of the login gate (T015-1). The middleware only sees that a marker cookie exists;
 * this checks the session once per page load and reacts when an API call reports it expired (AC4).
 * Results waiting in the sync queue stay on the device, so nothing is lost.
 */
export const SessionGuard = () => {
  const pathname = usePathname() ?? "";
  const isPublic = isPublicPath(pathname);

  useEffect(() => {
    if (isPublic) return;
    let alive = true;
    fetchSession()
      .then((me) => alive && !me && toWelcome())
      .catch(() => undefined); // server unreachable: stay, offline results are queued
    return () => {
      alive = false;
    };
  }, [isPublic]);

  useEffect(() => {
    if (isPublic) return;
    window.addEventListener(SESSION_EXPIRED_EVENT, toWelcome);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, toWelcome);
  }, [isPublic]);

  return null;
};

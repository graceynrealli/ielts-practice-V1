"use client";

import { useSyncExternalStore } from "react";

const subscribe = (change: () => void): (() => void) => {
  window.addEventListener("online", change);
  window.addEventListener("offline", change);
  return () => {
    window.removeEventListener("online", change);
    window.removeEventListener("offline", change);
  };
};

/** What the browser knows about the network: it says "offline" long before a silent socket times out. */
export const useDeviceOnline = (): boolean => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

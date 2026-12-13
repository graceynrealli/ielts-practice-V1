"use client";

import { DEFAULT_SETTINGS, parseSettings, type Settings } from "@ielts/shared";
import { useSyncExternalStore } from "react";

/** Device-local settings (FEAT-015): sound, volume, motion. Not tied to the account yet. */
export const SETTINGS_KEY = "ielts-settings-v1";
const CHANGED = "ielts:settings-changed";

export const readSettings = (storage: Pick<Storage, "getItem">): Settings => {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    return parseSettings(raw === null ? null : (JSON.parse(raw) as unknown));
  } catch {
    return parseSettings(null); // corrupt JSON or storage blocked: defaults, no error (AC7)
  }
};

export const writeSettings = (storage: Pick<Storage, "setItem">, settings: Settings): void => {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or blocked: the change still applies until the page closes.
  }
};

/** Cached snapshot so useSyncExternalStore sees a stable object until the stored value changes. */
let cache: { raw: string | null; value: Settings } | null = null;
let memory: Settings | null = null;

export const getSettings = (): Settings => {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    return memory ?? DEFAULT_SETTINGS;
  }
  if (cache && cache.raw === raw) return cache.value;
  const value = memory && raw === null ? memory : readSettings(window.localStorage);
  cache = { raw, value };
  return value;
};

export const updateSettings = (patch: Partial<Settings>): void => {
  const next = parseSettings({ ...getSettings(), ...patch });
  memory = next;
  writeSettings(window.localStorage, next);
  cache = null;
  window.dispatchEvent(new Event(CHANGED));
};

const subscribe = (callback: () => void): (() => void) => {
  window.addEventListener(CHANGED, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGED, callback);
    window.removeEventListener("storage", callback);
  };
};

export const useSettings = (): Settings => useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS);

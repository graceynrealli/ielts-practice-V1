import { DEFAULT_XP_CONFIG, xpValuesSchema, type XpValues } from "@ielts/shared";
import type { StorageLike } from "./local-store";

/** Last XP config loaded on this device: used by guests and offline (AC45). Not a secret. */
export const XP_CONFIG_KEY = "ielts-xp-config-v1";

export const readCachedXpConfig = (storage: StorageLike): XpValues | null => {
  try {
    const raw = storage.getItem(XP_CONFIG_KEY);
    if (!raw) return null;
    const parsed = xpValuesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export const cacheXpConfig = (storage: StorageLike, config: XpValues): void => {
  try {
    storage.setItem(XP_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Storage full or blocked: the next load tries again.
  }
};

/** Cached config, else the embedded 10/20/30. */
export const currentXpConfig = (storage: StorageLike): XpValues => readCachedXpConfig(storage) ?? { ...DEFAULT_XP_CONFIG };

/**
 * Loads `/api/xp-config`. A 404 (server not updated yet), a network error or a bad body falls back to
 * the cached config, then to DEFAULT_XP_CONFIG: this never throws.
 */
export const loadXpConfig = async (storage: StorageLike, request: () => Promise<Response>): Promise<XpValues> => {
  try {
    const res = await request();
    if (res.ok) {
      const parsed = xpValuesSchema.safeParse(await res.json());
      if (parsed.success) {
        cacheXpConfig(storage, parsed.data);
        return parsed.data;
      }
    }
  } catch {
    // fall through to the fallback
  }
  return currentXpConfig(storage);
};

export const fetchXpConfigFromBff = (): Promise<Response> => fetch("/api/xp-config", { credentials: "same-origin" });

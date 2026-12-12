import { DEFAULT_XP_CONFIG, xpValuesSchema, type ApiClient, type XpValues } from "@ielts/shared";
import type { KeyValueStore } from "./storage";

/** Last XP config the app could load; used offline and for guest XP (AC45). Not a secret. */
export const XP_CONFIG_KEY = "ielts-xp-config-v1";

/** The last saved config, or the built-in 10/20/30 when there is none or it is damaged. Never throws. */
export const readCachedXpConfig = async (store: KeyValueStore): Promise<XpValues> => {
  try {
    const raw = await store.getItem(XP_CONFIG_KEY);
    const parsed = raw ? xpValuesSchema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : { ...DEFAULT_XP_CONFIG };
  } catch {
    return { ...DEFAULT_XP_CONFIG };
  }
};

/**
 * GET /xp-config and remember it. When the call fails (offline, old API without the route) the last saved
 * config, or the default, is used instead: the picker and guest XP keep working.
 */
export const loadXpConfig = async (store: KeyValueStore, api: Pick<ApiClient, "getXpConfig">): Promise<XpValues> => {
  try {
    const config = await api.getXpConfig();
    try {
      await store.setItem(XP_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Not remembered; still use it now.
    }
    return config;
  } catch {
    return readCachedXpConfig(store);
  }
};

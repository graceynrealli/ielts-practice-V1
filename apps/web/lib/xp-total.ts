import type { StorageLike } from "./local-store";

/** Last total XP the server told this device, so the header chip still shows a number offline (spec section 7). Not a secret. */
export const XP_TOTAL_KEY = "ielts-xp-total-v1";

export const readCachedTotalXp = (storage: StorageLike): number | null => {
  try {
    const raw = storage.getItem(XP_TOTAL_KEY);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
};

export const cacheTotalXp = (storage: StorageLike, total: number): void => {
  try {
    storage.setItem(XP_TOTAL_KEY, String(total));
  } catch {
    // ignore: only a convenience for offline
  }
};

export type XpChip =
  | { kind: "loading" }
  | { kind: "hidden" }
  | { kind: "value"; value: number; label: string };

/** Loading: a placeholder. Unknown total (error and nothing on the device): hide. Otherwise the number, even 0 ("0 XP"). */
export const xpChipState = (input: { ready: boolean; totalXp: number | null }): XpChip => {
  if (!input.ready) return { kind: "loading" };
  if (input.totalXp === null) return { kind: "hidden" };
  return { kind: "value", value: input.totalXp, label: `Tổng ${input.totalXp} điểm XP` };
};

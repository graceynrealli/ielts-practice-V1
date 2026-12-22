import type { RoundCreated } from "@ielts/shared";

/** A Ghép chữ round is long, so it is kept in the tab: a reload must not lose it. No answers are secret here. */
export type SavedRound = {
  round: Extract<RoundCreated, { game: "ghepchu" }>;
  /** One entry per finished word, in round order; empty for a skipped word. */
  answers: string[][];
  startedAt: number;
};

export type RoundStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "ielts:ghepchu-round";
/** The API refuses a duration over one hour, so an older round cannot be submitted any more. */
export const SAVED_ROUND_MAX_AGE_MS = 50 * 60 * 1000;

/** Null on the server and when the browser blocks storage. */
export const tabStorage = (): RoundStorage | null => {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
};

const isSavedRound = (value: unknown): value is SavedRound => {
  const saved = value as Partial<SavedRound> | null;
  return saved?.round?.game === "ghepchu" && Array.isArray(saved.round.puzzles) && Array.isArray(saved.answers) && typeof saved.startedAt === "number";
};

export const loadSavedRound = (storage: RoundStorage | null, now: number): SavedRound | null => {
  try {
    const value: unknown = JSON.parse(storage?.getItem(KEY) ?? "null");
    return isSavedRound(value) && now - value.startedAt <= SAVED_ROUND_MAX_AGE_MS ? value : null;
  } catch {
    return null;
  }
};

export const saveRound = (storage: RoundStorage | null, saved: SavedRound): void => {
  try {
    storage?.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Without storage the round simply does not survive a reload.
  }
};

export const saveAnswers = (storage: RoundStorage | null, roundId: string, answers: string[][], now: number): void => {
  const saved = loadSavedRound(storage, now);
  if (saved?.round.roundId === roundId) saveRound(storage, { ...saved, answers });
};

export const clearSavedRound = (storage: RoundStorage | null): void => {
  try {
    storage?.removeItem(KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
};

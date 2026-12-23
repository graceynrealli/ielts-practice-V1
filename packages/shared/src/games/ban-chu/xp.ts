import { BAN_CHU } from "./config";

export type BanChuScoreInput = { claimedIds: readonly string[]; batchIds: readonly string[]; elapsedMs: number };
export type BanChuScore = { wordsCounted: number; xpEarned: number; reason?: "too_fast" };

/** XP of a ván before the daily cap. The client's claim is checked against the batch and the time played (AC31). */
export const scoreBanChuRound = ({ claimedIds, batchIds, elapsedMs }: BanChuScoreInput): BanChuScore => {
  const batch = new Set(batchIds);
  const valid = new Set(claimedIds.filter((id) => batch.has(id))).size;
  const wordsCounted = Math.min(valid, Math.max(0, Math.floor(elapsedMs / BAN_CHU.xp.msPerWord)));
  const xpEarned = Math.min(wordsCounted * BAN_CHU.xp.perWord, BAN_CHU.xp.maxPerRound);
  return { wordsCounted, xpEarned, ...(wordsCounted < valid ? { reason: "too_fast" as const } : {}) };
};

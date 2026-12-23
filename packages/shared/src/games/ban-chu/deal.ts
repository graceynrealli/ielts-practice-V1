import { pickWords, type GameWord, type Rng } from "../core";
import { VOCAB_LEVELS, type VocabLevel } from "../../vocab";
import { BAN_CHU } from "./config";
import type { BanChuWord } from "./types";

const { batch, minLength, maxLength, levelsAbove } = BAN_CHU.words;

export type DealInput = { pool: readonly GameWord[]; recentIds: readonly string[]; learnerLevel: VocabLevel; rng: Rng };

const meaningParts = (meaningVi: string): string[] =>
  meaningVi.normalize("NFC").toLowerCase().split(",").map((part) => part.trim()).filter(Boolean);

/**
 * The words of one ván: up to 80, no two spelled the same or sharing part of a meaning (AC6).
 * The server refuses to start below the minimum batch; this only deals what it can.
 */
export const dealBanChuWords = ({ pool, recentIds, learnerLevel, rng }: DealInput): BanChuWord[] => {
  const highest = VOCAB_LEVELS.indexOf(learnerLevel) + levelsAbove;
  let remaining = pool.filter((w) => VOCAB_LEVELS.indexOf(w.level) <= highest);
  const chosen: BanChuWord[] = [];
  const words = new Set<string>();
  const meanings = new Set<string>();

  while (chosen.length < batch) {
    const picked = pickWords({ pool: remaining, recentIds, learnerLevel, count: batch - chosen.length, rng, minLength, maxLength });
    if (!picked.length) break;
    for (const { id, word, meaningVi } of picked) {
      const parts = meaningParts(meaningVi);
      if (words.has(word) || parts.some((part) => meanings.has(part))) continue;
      words.add(word);
      parts.forEach((part) => meanings.add(part));
      chosen.push({ id, word, meaningVi });
    }
    const tried = new Set(picked.map((w) => w.id));
    remaining = remaining.filter((w) => !tried.has(w.id));
  }
  return chosen;
};

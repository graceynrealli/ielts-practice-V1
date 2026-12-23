import { dropOverlapping, pickWords, type GameWord, type PickWordsInput } from "@ielts/shared";

export type PickSearchWordsInput = Pick<PickWordsInput, "pool" | "recentIds" | "learnerLevel" | "count" | "rng"> & { maxLength: number };

/**
 * Picks up to `count` words of which none can be read inside another. A dropped word is replaced by
 * another pick from the words still usable, so only a thin pool gives fewer than `count`.
 */
export const pickSearchWords = ({ pool, count, maxLength, ...input }: PickSearchWordsInput): GameWord[] => {
  let chosen: GameWord[] = [];
  let remaining = pool.filter((w) => w.word.length <= maxLength);
  while (chosen.length < count && remaining.length > 0) {
    const picked = pickWords({ ...input, pool: remaining, count: count - chosen.length, maxLength });
    if (picked.length === 0) break;
    chosen = dropOverlapping([...chosen, ...picked]);
    remaining = remaining.filter((w) => !picked.includes(w) && dropOverlapping([...chosen, w]).length > chosen.length);
  }
  return chosen;
};

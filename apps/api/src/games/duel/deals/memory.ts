import { ConflictException } from "@nestjs/common";
import { MEMORY_DUEL_RULES as RULES, buildMemoryDeck, createRng, pickWords, type GameWord, type MemoryDuelDeal } from "@ielts/shared";
import { lowerLevel, type DealInput, type DuelDealer } from "./types";

const same = (text: string): string => text.trim().normalize("NFC").toLowerCase();

/** Words that may lie on one board together: of a fitting length, no word and no meaning twice. */
const usable = (pool: readonly GameWord[]): GameWord[] => {
  const words = new Set<string>();
  const meanings = new Set<string>();
  return pool.filter(({ word, meaningVi }) => {
    if (word.length < RULES.minWordLength || word.length > RULES.maxWordLength) return false;
    if (words.has(same(word)) || meanings.has(same(meaningVi))) return false;
    words.add(same(word));
    meanings.add(same(meaningVi));
    return true;
  });
};

export const memoryDealer = {
  canDeal: (pool: readonly GameWord[]): boolean => usable(pool).length >= RULES.pairs,
  deal: async ({ pool, levels, recentIds, memoryStyle, seed }: DealInput): Promise<MemoryDuelDeal> => {
    const words = pickWords({
      pool: usable(pool),
      recentIds,
      learnerLevel: lowerLevel(levels),
      count: RULES.pairs,
      rng: createRng(seed),
      minLength: RULES.minWordLength,
      maxLength: RULES.maxWordLength,
      anyCharacters: true,
    });
    if (words.length < RULES.pairs) throw new ConflictException("Not enough words for this game yet");
    return {
      cards: buildMemoryDeck(words, createRng(seed + 1)),
      firstSeat: createRng(seed + 2)() < 0.5 ? 0 : 1,
      style: await memoryStyle(),
    };
  },
} satisfies DuelDealer<MemoryDuelDeal>;

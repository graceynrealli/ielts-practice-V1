import { ConflictException } from "@nestjs/common";
import { GHEPCHU_RULES, buildGhepChu, createRng, isSpellable, pickWords, type GameWord, type GhepChuPuzzle } from "@ielts/shared";
import { lowerLevel, type DealInput, type DuelDealer } from "./types";

const fits = ({ word }: GameWord): boolean => isSpellable(word) && word.length >= GHEPCHU_RULES.minLength && word.length <= GHEPCHU_RULES.maxLength;

export const ghepChuDealer = {
  canDeal: (pool: readonly GameWord[]): boolean => pool.filter(fits).length >= GHEPCHU_RULES.minWords,
  deal: ({ settings, pool, levels, recentIds, seed }: DealInput): GhepChuPuzzle[] => {
    const words = pickWords({
      pool,
      recentIds,
      learnerLevel: lowerLevel(levels),
      count: settings.size ?? GHEPCHU_RULES.minWords,
      rng: createRng(seed),
      minLength: GHEPCHU_RULES.minLength,
      maxLength: GHEPCHU_RULES.maxLength,
    });
    if (words.length < GHEPCHU_RULES.minWords) throw new ConflictException("Not enough words for this game yet");
    const rng = createRng(seed + 1);
    return words.map((word) => buildGhepChu(word, rng));
  },
} satisfies DuelDealer<GhepChuPuzzle[]>;

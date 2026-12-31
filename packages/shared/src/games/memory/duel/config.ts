import { DUEL_RULES, DUEL_STORED_GAME } from "../../duel/config";

export const MEMORY_DUEL_GAME = DUEL_STORED_GAME.memory;

/** Every number of the Lật thẻ duel (FEAT-029 spec B2). */
export const MEMORY_DUEL_RULES = {
  ...DUEL_RULES,
  turnMs: 15_000,
  /** How late a flip may arrive after the deadline. */
  lagMs: 1_000,
  /** How long a wrong pair stays up. */
  showMs: 2_000,
  pairs: 8,
  cols: 4,
  idleTurnsToEnd: 6,
  xpPerPair: 1,
  minWordLength: 1,
  maxWordLength: 16,
} as const;

import { DUEL_RULES, DUEL_STORED_GAME } from "../../duel/config";

export const WORDSEARCH_DUEL_GAME = DUEL_STORED_GAME.wordsearch;

/** Every number of the Tìm từ duel (FEAT-030 spec). Boards are those of `WORD_SEARCH_LEVELS`. */
export const WORDSEARCH_DUEL_RULES = {
  ...DUEL_RULES,
  matchMs: 120_000,
  warnMs: 10_000,
  /** How late a claim may arrive after the deadline. */
  lagMs: 1_000,
  claimsPerSecond: 2,
  xpPerWord: 1,
  minWords: 3,
} as const;

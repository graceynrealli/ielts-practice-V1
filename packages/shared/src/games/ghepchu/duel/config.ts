import { DUEL_RULES, DUEL_STORED_GAME } from "../../duel/config";

export const GHEPCHU_DUEL_GAME = DUEL_STORED_GAME.ghepchu;

/** Every number of the Ghép chữ duel (FEAT-024 spec section 3). */
export const GHEPCHU_DUEL_RULES = {
  ...DUEL_RULES,
  roundMs: 30_000,
  /** How late a submission may arrive after the deadline. */
  lagMs: 1_000,
  revealMs: 3_000,
  sizes: [10, 15, 20],
  hintsPerMatch: 2,
  xpPerWord: 1,
} as const;

/** How a duel is stored in `game_rounds`, so its XP counts towards the daily cap of all games. */
export const GHEPCHU_DUEL_GAME = "ghepchu-duel";

/** Every number of the Ghép chữ duel (FEAT-024 spec section 3). */
export const GHEPCHU_DUEL_RULES = {
  countdownMs: 3_000,
  roundMs: 30_000,
  /** How late a submission may arrive after the deadline. */
  lagMs: 1_000,
  revealMs: 3_000,
  graceMs: 30_000,
  roomTtlMs: 10 * 60 * 1_000,
  sizes: [10, 15, 20],
  hintsPerMatch: 2,
  xpPerWord: 1,
  ticketTtlMs: 60_000,
  joinTriesPerMinute: 10,
} as const;

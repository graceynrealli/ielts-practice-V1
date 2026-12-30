/** Games that can be played as a duel. */
export const DUEL_GAMES = ["ghepchu", "memory", "wordsearch"] as const;
export type DuelGame = (typeof DUEL_GAMES)[number];

/** How a duel is stored in `game_rounds`, so its XP counts towards the daily cap of all games. */
export const DUEL_STORED_GAME = { ghepchu: "ghepchu-duel", memory: "memory-duel", wordsearch: "wordsearch-duel" } as const;
export type DuelStoredGame = (typeof DUEL_STORED_GAME)[DuelGame];
export const isDuelStoredGame = (game: string): game is DuelStoredGame => (Object.values(DUEL_STORED_GAME) as string[]).includes(game);

/** The numbers every duel shares; each game adds its own beside its rules. */
export const DUEL_RULES = {
  countdownMs: 3_000,
  graceMs: 30_000,
  roomTtlMs: 10 * 60 * 1_000,
  ticketTtlMs: 60_000,
  joinTriesPerMinute: 10,
} as const;

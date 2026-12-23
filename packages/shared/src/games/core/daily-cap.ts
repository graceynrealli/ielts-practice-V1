/** XP all games together may award one learner per local day. */
export const DEFAULT_GAME_DAILY_CAP = 20;

/** Applies the daily cap: returns the XP actually awarded now. */
export const applyDailyCap = (earned: number, awardedToday: number, config: { dailyCap: number } = { dailyCap: DEFAULT_GAME_DAILY_CAP }): number =>
  Math.max(0, Math.min(earned, config.dailyCap - awardedToday));

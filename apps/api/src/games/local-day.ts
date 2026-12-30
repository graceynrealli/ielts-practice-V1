const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of the learner's local day, as an instant. */
export const localDayStart = (now: Date, tzOffsetMinutes: number): Date => {
  const shifted = now.getTime() + tzOffsetMinutes * 60_000;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - tzOffsetMinutes * 60_000);
};

/** The first-ván bonus and duels keep Vietnam days, whatever time zone a client sends. */
export const VIETNAM_OFFSET_MINUTES = 420;

export const vietnamDay = (now: Date): string => new Date(now.getTime() + VIETNAM_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10);

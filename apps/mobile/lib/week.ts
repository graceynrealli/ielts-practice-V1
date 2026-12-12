const DAY_MS = 86_400_000;

export const WEEK_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

/** Local-calendar day number (days since 1970) in a zone `tzOffsetMinutes` ahead of UTC. */
const dayNumber = (ms: number, tzOffsetMinutes: number): number => Math.floor((ms + tzOffsetMinutes * 60_000) / DAY_MS);

/**
 * Which days of the current week (Monday first) have at least one attempt, in the learner's zone.
 * Days after `now` are always false. Invalid dates are ignored.
 */
export const weekActivity = (createdAts: readonly string[], now: Date, tzOffsetMinutes: number): boolean[] => {
  const today = dayNumber(now.getTime(), tzOffsetMinutes);
  // 1970-01-01 was a Thursday: (day + 3) % 7 is 0 for Monday.
  const monday = today - ((today + 3) % 7);
  const days = new Array<boolean>(7).fill(false);
  for (const iso of createdAts) {
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) continue;
    const offset = dayNumber(ms, tzOffsetMinutes) - monday;
    if (offset >= 0 && offset <= today - monday) days[offset] = true;
  }
  return days;
};

/** Index (0 = Monday) of today in the same zone. */
export const todayIndex = (now: Date, tzOffsetMinutes: number): number => {
  const today = dayNumber(now.getTime(), tzOffsetMinutes);
  return (today + 3) % 7;
};

/** Best score among completed lessons, or null. */
export const bestScore = (scores: readonly (number | null)[]): number | null => {
  const real = scores.filter((s): s is number => s !== null);
  return real.length === 0 ? null : Math.max(...real);
};

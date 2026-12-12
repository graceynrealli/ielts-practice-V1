export interface WeekDay {
  label: string;
  active: boolean;
  today: boolean;
}

const LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const DAY_MS = 86_400_000;

/** Whole days since 1970-01-01 in the local time zone given by `tzOffsetMinutes`. */
const dayNumber = (date: Date, tzOffsetMinutes: number): number =>
  Math.floor((date.getTime() + tzOffsetMinutes * 60_000) / DAY_MS);

/** The current week, Monday first. A day is active when at least one date falls on it. */
export const weekActivity = (isoDates: readonly string[], now: Date, tzOffsetMinutes: number): WeekDay[] => {
  const today = dayNumber(now, tzOffsetMinutes);
  // 1970-01-01 was a Thursday; (day + 3) % 7 is 0 for Monday.
  const monday = today - ((today + 3) % 7);
  const active = new Set<number>();
  for (const iso of isoDates) {
    const t = Date.parse(iso);
    if (!Number.isNaN(t)) active.add(dayNumber(new Date(t), tzOffsetMinutes));
  }
  return LABELS.map((label, i) => ({ label, active: active.has(monday + i), today: monday + i === today }));
};

/** How many of the dates fall on today's local date. */
export const countToday = (isoDates: readonly string[], now: Date, tzOffsetMinutes: number): number => {
  const today = dayNumber(now, tzOffsetMinutes);
  return isoDates.filter((iso) => {
    const t = Date.parse(iso);
    return !Number.isNaN(t) && dayNumber(new Date(t), tzOffsetMinutes) === today;
  }).length;
};

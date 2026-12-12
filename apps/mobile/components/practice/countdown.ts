/** Pure helpers for the per-question countdown. No timers here: the caller owns the clock. */

export type Urgency = "calm" | "warn" | "crit";

/** Whole seconds left, rounded up so the display shows 1 until the very end; never negative. */
export const remainingSeconds = (deadline: number, now: number): number =>
  Math.max(0, Math.ceil((deadline - now) / 1000));

/** Share of the limit still left, 0..1. */
export const remainingFraction = (deadline: number, now: number, limitSeconds: number): number => {
  if (limitSeconds <= 0) return 0;
  return Math.min(1, Math.max(0, (deadline - now) / (limitSeconds * 1000)));
};

/** Sky blue above 10 s, amber at 10 s or less, red at 5 s or less. */
export const urgencyOf = (seconds: number): Urgency => (seconds <= 5 ? "crit" : seconds <= 10 ? "warn" : "calm");

export const hasExpired = (deadline: number, now: number): boolean => now >= deadline;

export type Milestone = 10 | 5;

/**
 * The one spoken message due at this moment, or null. Each milestone is spoken once:
 * `announced` lists those already spoken. Starting a question already below 10 s speaks only the nearest one.
 */
export const nextAnnouncement = (
  seconds: number,
  announced: readonly Milestone[],
): { milestone: Milestone; message: string } | null => {
  if (seconds <= 0) return null;
  if (seconds <= 5 && !announced.includes(5)) return { milestone: 5, message: "Còn 5 giây" };
  if (seconds <= 10 && seconds > 5 && !announced.includes(10)) return { milestone: 10, message: "Còn 10 giây" };
  return null;
};

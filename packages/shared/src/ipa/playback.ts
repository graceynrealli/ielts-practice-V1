export const SPEEDS = [0.5, 0.75, 1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/** Time to move into position before the sound, and to come back after it (normal speed). */
export const LEAD_MS = 450;
export const TAIL_MS = 350;
/** Used until the audio file reports its length, and as the shortest a position is held. */
export const MIN_SOUND_MS = 600;

export const totalMs = (soundMs: number): number => LEAD_MS + soundMs + TAIL_MS;

/**
 * Animation progress (0 to 1) after `elapsedMs` at normal speed. The part inside `span` is stretched to last
 * exactly as long as the sound.
 */
export const progressAt = (elapsedMs: number, [from, to]: readonly [number, number], soundMs: number): number => {
  if (elapsedMs <= LEAD_MS) return (Math.max(0, elapsedMs) / LEAD_MS) * from;
  if (elapsedMs <= LEAD_MS + soundMs) return from + ((elapsedMs - LEAD_MS) / soundMs) * (to - from);
  return Math.min(1, to + ((elapsedMs - LEAD_MS - soundMs) / TAIL_MS) * (1 - to));
};

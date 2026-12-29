/** The duel's time and timers, injectable so tests do not have to wait 30 seconds. */
export type DuelClock = {
  now(): number;
  /** Runs `run` after `ms`; the returned function cancels it. */
  schedule(ms: number, run: () => Promise<void>): () => void;
};

export const DUEL_CLOCK = Symbol("DUEL_CLOCK");

export const systemClock: DuelClock = {
  now: () => Date.now(),
  schedule: (ms, run) => {
    const timer = setTimeout(() => void run(), ms);
    return () => clearTimeout(timer);
  },
};

/**
 * One shared result for a repeated async call. While a call is running everyone awaits the same promise,
 * and a successful result is reused for `ttlMs`. A failure is never kept, so the next caller retries.
 * Used for /api/session and /api/admin/me, which several components ask for on every page.
 */
export type SharedCall<T> = { (): Promise<T>; reset: () => void };

export const sharedCall = <T>(run: () => Promise<T>, ttlMs: number, now: () => number = Date.now): SharedCall<T> => {
  let current: { promise: Promise<T>; expiresAt: number } | null = null;
  let generation = 0;

  const call = (): Promise<T> => {
    if (current && now() < current.expiresAt) return current.promise;
    const mine = generation;
    const promise = run();
    const entry = { promise, expiresAt: Number.POSITIVE_INFINITY };
    current = entry;
    promise.then(
      () => {
        if (current === entry) entry.expiresAt = now() + ttlMs;
      },
      () => {
        if (current === entry && mine === generation) current = null;
      },
    );
    return promise;
  };
  call.reset = () => {
    generation += 1;
    current = null;
  };
  return call;
};

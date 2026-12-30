/**
 * The free API sleeps when idle and needs about a minute to wake. Login waits for it instead of failing:
 * the BFF answers 503 (or the platform 504) while the API is not ready.
 */
export const LOGIN_RETRY_DELAY_MS = 10_000;
export const LOGIN_MAX_RETRIES = 6;
/** A request still pending after this long is most likely waiting for the API to wake. */
export const LOGIN_SLOW_AFTER_MS = 5_000;

const WAKING_STATUSES: ReadonlySet<number> = new Set([503, 504]);

export interface WakeRetryOptions {
  /** Called at most once, when the API turns out to be slow or not ready. */
  onWaking?: (() => void) | undefined;
  sleep?: (ms: number) => Promise<void>;
  /** Cancels the login: no more retries, and a late answer is dropped. */
  signal?: AbortSignal | undefined;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const sendWithWakeRetry = async (send: () => Promise<Response>, { onWaking, sleep = wait, signal }: WakeRetryOptions = {}): Promise<Response> => {
  let notified = false;
  const notify = (): void => {
    if (notified) return;
    notified = true;
    onWaking?.();
  };
  const slowTimer = setTimeout(notify, LOGIN_SLOW_AFTER_MS);
  try {
    const attempt = async (): Promise<Response> => {
      signal?.throwIfAborted();
      const answer = await send();
      signal?.throwIfAborted();
      return answer;
    };
    let res = await attempt();
    for (let retry = 0; retry < LOGIN_MAX_RETRIES && WAKING_STATUSES.has(res.status); retry++) {
      notify();
      await sleep(LOGIN_RETRY_DELAY_MS);
      res = await attempt();
    }
    return res;
  } finally {
    clearTimeout(slowTimer);
  }
};

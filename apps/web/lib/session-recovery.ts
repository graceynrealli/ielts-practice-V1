import type { Me } from "@ielts/shared";
import { SESSION_RECOVERED_EVENT } from "./gate";
import { LOGIN_MAX_RETRIES, LOGIN_RETRY_DELAY_MS } from "./login-retry";

export interface SessionRecoveryOptions {
  /** The signed-in user, null for a signed-out visitor; throws while the server cannot answer. */
  check: () => Promise<Me | null>;
  /** The session answered after at least one failure: screens that gave up should ask again. */
  onRecovered: () => void;
  onSignedOut: () => void;
  sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Reopening the app often finds the API asleep, and each screen asks for the session only once.
 * This keeps asking for about a minute, the same patience as sign-in, without reloading the page.
 */
export const createSessionRecovery = ({ check, onRecovered, onSignedOut, sleep = wait }: SessionRecoveryOptions) => {
  let failed = false;
  let running = false;
  let stopped = false;

  const run = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      for (let attempt = 0; attempt <= LOGIN_MAX_RETRIES && !stopped; attempt++) {
        if (attempt > 0) await sleep(LOGIN_RETRY_DELAY_MS);
        if (stopped) return;
        try {
          const me = await check();
          if (stopped) return;
          const recovered = failed;
          failed = false;
          if (!me) onSignedOut();
          else if (recovered) onRecovered();
          return;
        } catch {
          failed = true;
        }
      }
    } finally {
      running = false;
    }
  };

  return {
    run,
    /** For "the tab is visible again" and "the network is back": only does something after a failure. */
    retry: (): Promise<void> => (failed ? run() : Promise.resolve()),
    stop: (): void => {
      stopped = true;
    },
  };
};

/** Calls `listener` when the session answers after having failed; returns the unsubscribe function. */
export const onSessionRecovered = (listener: () => void): (() => void) => {
  window.addEventListener(SESSION_RECOVERED_EVENT, listener);
  return () => window.removeEventListener(SESSION_RECOVERED_EVENT, listener);
};

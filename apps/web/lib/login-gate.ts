export interface LoginGate {
  /** The signal for a new login, or null while another one is still running. */
  start: () => AbortSignal | null;
  /** Frees the gate, unless a newer login has taken it since. */
  finish: (signal: AbortSignal) => void;
  /** Cancels the running login, if any. */
  abort: () => void;
}

/** Login can wait a minute for the API to wake: keep it to one at a time, and let the screen cancel it. */
export const createLoginGate = (): LoginGate => {
  let current: AbortController | null = null;
  return {
    start: () => {
      if (current) return null;
      current = new AbortController();
      return current.signal;
    },
    finish: (signal) => {
      if (current?.signal === signal) current = null;
    },
    abort: () => {
      current?.abort();
      current = null;
    },
  };
};

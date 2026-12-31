import { sharedCall, type SharedCall } from "./shared-call";

/** Seconds an answer about the signed-in learner is reused while they move between pages. */
const MY_DATA_SHARE_MS = 30_000;

const entries = new Map<string, SharedCall<unknown>>();

/** One request per `key` for every caller within the window. A failure is not kept. */
export const sharedMyData = <T>(key: string, run: () => Promise<T>): Promise<T> => {
  let entry = entries.get(key) as SharedCall<T> | undefined;
  if (!entry) {
    entry = sharedCall(run, MY_DATA_SHARE_MS);
    entries.set(key, entry);
  }
  return entry();
};

/** Call whenever the learner's data may have changed: a write, a finished game, sign-in or sign-out. */
export const forgetMyData = (): void => entries.clear();

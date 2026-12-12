import type { Me } from "@ielts/shared";
import { claimQueue, mergeGuestIntoAccount, type MergeApi, type MergeOutcome } from "./merge-guest";
import type { KeyValueStore } from "./storage";
import { flushQueue, type FlushResult, type SendJob } from "./sync-queue";

/** Claims the queue for `me` and only then makes them the active user, so no send can use the new token for another account's jobs. */
export const activateUser = async (store: KeyValueStore, me: Me, applyUser: (me: Me) => void): Promise<void> => {
  await claimQueue(store, me.id);
  applyUser(me);
};

export interface AccountSyncResult {
  merge: MergeOutcome;
  flush: FlushResult;
}

/**
 * Runs after sign-in and again whenever the app opens or the network returns while signed in.
 * Claims the queue first (so jobs of another account are dropped before any send), merges guest data, then sends waiting results.
 * Never throws: the learner can keep using the app if a step fails.
 */
export const syncAccount = async (store: KeyValueStore, me: Me, mergeApi: MergeApi, send: SendJob): Promise<AccountSyncResult> => {
  await claimQueue(store, me.id);
  const merge = await mergeGuestIntoAccount(store, mergeApi);
  const flush = await flushQueue(store, send).catch((): FlushResult => ({ sent: 0, dropped: 0, pending: 0 }));
  return { merge, flush };
};

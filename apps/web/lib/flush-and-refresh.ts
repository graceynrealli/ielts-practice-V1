import type { StorageLike } from "./local-store";
import { flushQueue, type FlushResult, type SendJob } from "./sync-queue";

/**
 * Sends the waiting results and, when the server took any, asks for the header numbers again:
 * XP and streak may have been loaded before these results arrived.
 */
export const flushAndRefresh = async (storage: StorageLike, send: SendJob, refresh: () => void): Promise<FlushResult> => {
  const result = await flushQueue(storage, send);
  if (result.sent > 0) refresh();
  return result;
};

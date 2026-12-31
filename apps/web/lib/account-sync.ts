import type { Me } from "@ielts/shared";
import { forgetMyData } from "./me-cache";
import { PROGRESS_CHANGED_EVENT, claimQueue, mergeGuestIntoAccount, type MergeOutcome } from "./merge-guest";
import { fetchProgressStrict, fetchTotalXp, postAttemptOnline, putProgressOnline } from "./session";

/**
 * Runs after sign-in and again whenever the app opens while signed in (AC13 retry).
 * Never throws: the learner can keep using the app if the merge fails.
 */
export const syncAccount = async (me: Me): Promise<MergeOutcome> => {
  const storage = window.localStorage;
  claimQueue(storage, me.id);
  const outcome = await mergeGuestIntoAccount(storage, {
    fetchProgress: () => {
      forgetMyData(); // the merge compares with the server as it is now
      return fetchProgressStrict();
    },
    putProgress: putProgressOnline,
    postAttempt: postAttemptOnline,
    fetchTotalXp,
  });
  if (outcome.status === "merged") window.dispatchEvent(new Event(PROGRESS_CHANGED_EVENT));
  return outcome;
};

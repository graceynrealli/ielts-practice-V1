import type { FirstWin } from "@ielts/shared";
import { useEffect, useState } from "react";
import { getFirstWin } from "../../../lib/games/client";
import { isSignedIn } from "../../../lib/session";

/** Today's bonus, or null while unknown: loading, a guest (never asked) or an API that cannot say. */
export const useFirstWin = (): FirstWin | null => {
  const [firstWin, setFirstWin] = useState<FirstWin | null>(null);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        if (!(await isSignedIn())) return;
        const answer = await getFirstWin();
        if (alive) setFirstWin(answer);
      } catch {
        // No guessed number: the screen keeps its usual line (AC22).
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  return firstWin;
};

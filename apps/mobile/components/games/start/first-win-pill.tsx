import { firstWinLine, type FirstWin } from "@ielts/shared";
import { useEffect, useState } from "react";

import { api } from "../../../lib/api";
import { useSession } from "../../../lib/session";
import { Pill } from "./start-screen";

/**
 * Today's first-ván bonus. Nothing while it loads, for a guest, when it is off, or when the API cannot
 * say (an old one answers 404): no number is guessed and the screen keeps its usual line.
 */
export function FirstWinPill() {
  const { user, savedCount } = useSession();
  const userId = user?.id ?? null;
  const [firstWin, setFirstWin] = useState<FirstWin | null>(null);

  // savedCount: a duel pushed over this screen may have used up the bonus.
  useEffect(() => {
    setFirstWin(null);
    if (userId === null) return;
    let alive = true;
    api.getFirstWin().then(
      (answer) => { if (alive) setFirstWin(answer); },
      () => undefined,
    );
    return () => { alive = false; };
  }, [userId, savedCount]);

  const line = firstWinLine(firstWin);
  return line ? <Pill text={line} /> : null;
}

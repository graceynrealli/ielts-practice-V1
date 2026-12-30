import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";

import { speak } from "../word-search-ui";
import type { Clue, MatchState } from "./claims";

export type ClaimNews = Clue & { takenBy: 0 | 1 };

export const isTaken = (clue: Clue): clue is ClaimNews => clue.takenBy !== null;

/**
 * The word taken last, and the voice for whoever took it. Words already taken when the screen opens are not news.
 * It lives above the board so that the last word of a match is still spoken.
 */
export const useClaimNews = (match: MatchState, you: number): ClaimNews | null => {
  const known = useRef(new Set(match.words.filter(isTaken).map((clue) => clue.index)));
  const [news, setNews] = useState<ClaimNews | null>(null);

  useEffect(() => {
    for (const clue of match.words.filter(isTaken)) {
      if (known.current.has(clue.index)) continue;
      known.current.add(clue.index);
      setNews(clue);
      if (clue.takenBy === you && clue.word) speak(clue.word);
    }
  }, [match.words, you]);

  useEffect(() => () => void Speech.stop(), []);

  return news;
};

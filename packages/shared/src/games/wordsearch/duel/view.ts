import type { DuelXp } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import { isoTime } from "../../duel/time";
import type { WordSearchClue, WordSearchMatchView } from "./api";
import { claimOf, type WordSearchDuelMatch, type WordSearchDuelWord } from "./state";

/** Fields are listed one by one so that nothing of an unclaimed word is sent by accident. */
const clueOf = (match: WordSearchDuelMatch, { word, meaningVi }: WordSearchDuelWord, index: number): WordSearchClue => {
  const claim = claimOf(match, index);
  const clue = { index, meaningVi, length: word.length };
  if (claim) return { ...clue, word, takenBy: claim.seat, start: claim.start, end: claim.end };
  return match.level === "easy" ? { ...clue, word, takenBy: null } : { ...clue, firstLetter: word.slice(0, 1), takenBy: null };
};

/** Where the word was claimed, else where the dealer put it. Only for a finished match. */
const revealedWord = (match: WordSearchDuelMatch, { word, meaningVi, start, end }: WordSearchDuelWord, index: number) => {
  const claim = claimOf(match, index);
  return { word, meaningVi, takenBy: claim?.seat ?? null, start: claim?.start ?? start, end: claim?.end ?? end };
};

/** What a player may see of a match: both see the same. */
export const wordSearchMatchView = (match: WordSearchDuelMatch, _seat: Seat, xp?: DuelXp): WordSearchMatchView => {
  const running = match.status === "countdown" || match.status === "in_progress";
  // The board is shown from the end of the countdown on.
  const words = match.opened ? match.words : [];
  return {
    matchId: match.matchId,
    status: match.status,
    level: match.level,
    size: match.cells.length === 8 ? 8 : 9,
    deadlineAt: isoTime(match.phaseEndsAt),
    cells: match.opened ? match.cells : [],
    words: words.map((word, i) => clueOf(match, word, i)),
    result: running
      ? null
      : {
          winnerSeat: match.winnerSeat,
          endReason: match.endReason!,
          words: words.map((word, i) => revealedWord(match, word, i)),
          ...(xp ?? { xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }),
        },
  };
};

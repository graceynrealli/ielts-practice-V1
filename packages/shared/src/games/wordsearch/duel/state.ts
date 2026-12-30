import type { BaseMatch, DuelRoomState, Seat } from "../../duel/state";
import type { WordSearchCell, WordSearchMatchView } from "./api";

/** Everything here is plain JSON: the server stores it between actions. Times are epoch milliseconds. */

/** A hidden word and where the dealer put it. */
export type WordSearchDuelWord = { wordId: string; word: string; meaningVi: string; start: WordSearchCell; end: WordSearchCell };

export type WordSearchDeal = { level: WordSearchMatchView["level"]; cells: string[][]; words: WordSearchDuelWord[] };

/** An accepted claim; `start` and `end` are the selection the player made, which may read the word backwards. */
export type WordSearchDuelClaim = { wordIndex: number; seat: Seat; actionId: string; start: WordSearchCell; end: WordSearchCell; at: number };

export type WordSearchDuelMatch = BaseMatch &
  WordSearchDeal & {
    /** False until the countdown is over: a match cancelled before that showed nobody its board. */
    opened: boolean;
    /** In the order the server accepted them. */
    claims: WordSearchDuelClaim[];
  };

export type WordSearchDuelRoom = DuelRoomState<WordSearchDuelMatch>;

export const claimOf = (match: WordSearchDuelMatch, wordIndex: number): WordSearchDuelClaim | undefined => match.claims.find((claim) => claim.wordIndex === wordIndex);

export const wordSearchScoreOf = (match: WordSearchDuelMatch, seat: Seat): number => match.claims.filter((claim) => claim.seat === seat).length;

export const allClaimed = (match: WordSearchDuelMatch): boolean => match.claims.length === match.words.length;

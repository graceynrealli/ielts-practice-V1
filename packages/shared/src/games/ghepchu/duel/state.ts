import type { BaseMatch, DuelRoomState, Seat } from "../../duel/state";
import type { GhepChuPuzzle } from "../puzzle";

export { SEATS, isRunning, otherSeat } from "../../duel/state";
export type { DuelEndReason, DuelMatchStatus, DuelPlayer, DuelRoomStatus, Seat } from "../../duel/state";

/** Everything here is plain JSON: the server stores it between actions. Times are epoch milliseconds. */
export type DuelSettings = { topic: string | null; size: number };
export type DuelSubmission = { actionId: string; letters: string[]; correct: boolean; ms: number };
export type DuelHint = { actionId: string; position: number; letter: string };
export type DuelRound = {
  submissions: [DuelSubmission | null, DuelSubmission | null]; hints: [DuelHint[], DuelHint[]];
  /** Hint requests that were charged but could open nothing, by actionId. */
  wastedHints?: [string[], string[]];
};

export type DuelMatch = BaseMatch & {
  /** Server only: these carry the answers. */
  puzzles: GhepChuPuzzle[];
  roundIndex: number;
  phase: "open" | "reveal";
  openedAt: number;
  rounds: DuelRound[];
  hintsLeft: [number, number];
};

export type DuelRoom = DuelRoomState<DuelMatch, DuelSettings>;

/** A word is closed once it was revealed: only then does it count and may be shown to both. */
export const closedRounds = (match: DuelMatch): number => {
  if (match.status === "countdown") return 0;
  return match.phase === "reveal" ? match.roundIndex + 1 : match.roundIndex;
};

export const duelScoreOf = (match: DuelMatch, seat: Seat): number =>
  match.rounds.slice(0, closedRounds(match)).filter((round) => round.submissions[seat]?.correct).length;

/** Total time of the right words, for breaking a tie. */
export const rightMsOf = (match: DuelMatch, seat: Seat): number =>
  match.rounds.slice(0, closedRounds(match)).reduce((sum, round) => sum + (round.submissions[seat]?.correct ? round.submissions[seat].ms : 0), 0);

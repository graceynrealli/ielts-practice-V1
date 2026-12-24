import type { GhepChuPuzzle } from "../puzzle";

/** Everything here is plain JSON: the server stores it between actions. Times are epoch milliseconds. */
export type Seat = 0 | 1;
export const SEATS: readonly Seat[] = [0, 1];
export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export type DuelSettings = { topic: string | null; size: number };
export type DuelRoomStatus = "waiting" | "ready" | "in_match" | "closed" | "expired";
export type DuelMatchStatus = "countdown" | "in_progress" | "completed" | "cancelled";
export type DuelEndReason = "finished" | "left" | "disconnect_timeout" | "cancelled";

export type DuelPlayer = {
  userId: string; nickname: string; ready: boolean; rematch: boolean; connected: boolean; disconnectedAt: number | null;
  /** Gone because the server restarted, and not yet back: missing the grace period then costs nothing. */
  droppedByServer?: boolean;
};
export type DuelSubmission = { actionId: string; letters: string[]; correct: boolean; ms: number };
export type DuelHint = { actionId: string; position: number; letter: string };
export type DuelRound = {
  submissions: [DuelSubmission | null, DuelSubmission | null]; hints: [DuelHint[], DuelHint[]];
  /** Hint requests that were charged but could open nothing, by actionId. */
  wastedHints?: [string[], string[]];
};

export type DuelMatch = {
  matchId: string;
  status: DuelMatchStatus;
  /** Server only: these carry the answers. */
  puzzles: GhepChuPuzzle[];
  /** Who played, kept after a player leaves the room. */
  players: [{ userId: string; nickname: string }, { userId: string; nickname: string }];
  roundIndex: number;
  phase: "open" | "reveal";
  openedAt: number;
  phaseEndsAt: number;
  rounds: DuelRound[];
  hintsLeft: [number, number];
  winnerSeat: Seat | null;
  endReason: DuelEndReason | null;
  /** Who walked out or stayed away: earns nothing. */
  forfeitedSeat: Seat | null;
  startedAt: number;
  endedAt: number | null;
};

export type DuelRoom = {
  roomId: string;
  code: string;
  settings: DuelSettings;
  status: DuelRoomStatus;
  ownerSeat: Seat;
  players: [DuelPlayer | null, DuelPlayer | null];
  match: DuelMatch | null;
  version: number;
  /** When a room that is not playing closes itself. */
  expiresAt: number;
};

export const isRunning = (match: DuelMatch | null): match is DuelMatch => match !== null && (match.status === "countdown" || match.status === "in_progress");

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

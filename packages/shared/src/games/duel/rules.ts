import type { BaseMatch, DuelEndReason, Seat } from "./state";

export type DuelErrorCode =
  | "ROOM_FULL" | "ROOM_CLOSED" | "NOT_IN_ROOM" | "NOT_OWNER" | "NOT_READY" | "WRONG_ROUND" | "ALREADY_SUBMITTED" | "TOO_LATE"
  | "INCOMPLETE" | "NO_HINTS" | "WORD_LIMIT" | "INVALID" | "GAME_DISABLED" | "NOT_YOUR_TURN" | "CARD_UNAVAILABLE" | "NO_WORD" | "WORD_TAKEN";
export type DuelAck = { ok: true } | { ok: false; code: DuelErrorCode };

export type DuelXp = { xpAwarded: number; dailyXpToday: number; dailyCap: number; xpBonus?: number; capReached?: boolean };
export type DuelFinish = { endReason: DuelEndReason; winnerSeat: Seat | null };

/** What a finished match leaves behind: the history, and per seat the score and the words met and learned. */
export type DuelSeatRecord = { score: number; seen: string[]; learned: string[] };
export type DuelRecord = { words: { wordId: string; correct: boolean[] }[]; seats: [DuelSeatRecord, DuelSeatRecord] };

/**
 * The rules of one game, plugged into the frame. The frame owns the room, the countdown, grace periods, leaving,
 * rematches and XP. Functions change the match they are given in place. `M` stays plain JSON.
 * Declared as methods so that rules of one game fit where rules of any game are expected.
 */
export type DuelGameRules<M extends BaseMatch = BaseMatch, D = unknown, A = unknown> = {
  xpPerPoint: number;
  /** False refuses the start with INVALID. */
  validDeal?(deal: D): boolean;
  /** `base` is a match in its countdown. */
  createMatch(base: BaseMatch, deal: D, now: number): M;
  /** The countdown is over: set `status` to in_progress and the first deadline. */
  open(match: M, now: number): void;
  /**
   * Also called once the match is over, so that a resent action can be answered. To end the match from here,
   * make `nextDeadline` now and return the finish from the next `tick`.
   */
  act(match: M, seat: Seat, action: A, now: number): DuelAck;
  /** Only while in_progress. */
  tick(match: M, now: number): DuelFinish | "changed" | null;
  nextDeadline(match: M): number;
  /**
   * For a match that runs against one clock: when its time is up. A grace period still running then costs no seat;
   * the match is scored as usual. Without this, whoever's grace runs out while the match is open forfeits it.
   */
  clockEndsAt?(match: M): number;
  /** False and someone leaves: the match is cancelled instead of lost. */
  hasPlay(match: M): boolean;
  /** Before a match is given to the player who stayed. */
  onForfeit?(match: M, stayed: Seat): void;
  scoreOf(match: M, seat: Seat): number;
  /** Extra fields of a player in the view. */
  playerExtras?(match: M | null, seat: Seat): object;
  /** The `match` part of what `seat` is sent; must not carry anything the seat may not know. */
  view(match: M, seat: Seat, xp?: DuelXp): unknown;
  record(match: M): DuelRecord;
};

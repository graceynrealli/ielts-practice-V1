import type { BaseMatch, DuelRoomState, Seat } from "../../duel/state";
import type { MemoryCard } from "../deck";
import type { MemoryStyle } from "../style";

/** Everything here is plain JSON: the server stores it between actions. */

/** What a match is dealt from: 16 shuffled cards, who starts and the board look in force. */
export type MemoryDuelDeal = { cards: MemoryCard[]; firstSeat: Seat; style: MemoryStyle };

export type MemoryDuelCard = MemoryCard & { takenBy: Seat | null };

export type MemoryDuelMatch = BaseMatch & {
  /** Server only: the faces and which two belong together. A card is known to clients by its position. */
  cards: MemoryDuelCard[];
  style: MemoryStyle;
  /** Rises with every new 15 second window. */
  turn: number;
  turnSeat: Seat;
  phase: "turn" | "show";
  /** Positions face up and not taken. */
  open: number[];
  /** Turns in a row that ran out without a card being turned. */
  idleTurns: number;
  /** The last turn that ran out, so that a flip for it is told it was too late. */
  expiredTurn: number | null;
  /** Word ids with at least one card turned. */
  seen: string[];
  /** Accepted actionIds of each seat, so that a resend counts once. */
  accepted: [string[], string[]];
};

export type MemoryDuelRoom = DuelRoomState<MemoryDuelMatch>;

export const pairsOf = (match: MemoryDuelMatch, seat: Seat): number => match.cards.filter((card) => card.side === "word" && card.takenBy === seat).length;

export const allTaken = (match: MemoryDuelMatch): boolean => match.cards.every((card) => card.takenBy !== null);

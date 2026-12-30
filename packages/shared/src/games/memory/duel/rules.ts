import type { DuelAck, DuelErrorCode, DuelFinish, DuelGameRules } from "../../duel/rules";
import { SEATS, otherSeat, type Seat } from "../../duel/state";
import { isMemoryMatch } from "../deck";
import type { MemoryFlip } from "./api";
import { MEMORY_DUEL_RULES as RULES } from "./config";
import { allTaken, pairsOf, type MemoryDuelDeal, type MemoryDuelMatch } from "./state";
import { memoryMatchView } from "./view";

/** The Lật thẻ duel (FEAT-029 spec B2), plugged into the duel frame. */

const OK: DuelAck = { ok: true };
const fail = (code: DuelErrorCode): DuelAck => ({ ok: false, code });

const openTurn = (match: MemoryDuelMatch, seat: Seat, now: number): void => {
  match.turn += 1;
  match.turnSeat = seat;
  match.phase = "turn";
  match.open = [];
  match.phaseEndsAt = now + RULES.turnMs;
};

/** The second card of a move: the pair is taken, or both stay up for a moment. */
const settlePair = (match: MemoryDuelMatch, seat: Seat, now: number): void => {
  const [first, second] = match.open.map((position) => match.cards[position]!);
  if (!isMemoryMatch(first!, second!)) {
    match.phase = "show";
    match.phaseEndsAt = now + RULES.showMs;
    return;
  }
  first!.takenBy = second!.takenBy = seat;
  openTurn(match, seat, now);
  // Nothing left to play: the next tick ends the match.
  if (allTaken(match)) match.phaseEndsAt = now;
};

const flip = (match: MemoryDuelMatch, seat: Seat, action: MemoryFlip, now: number): DuelAck => {
  if (action.matchId !== match.matchId) return fail("WRONG_ROUND");
  if (match.accepted[seat].includes(action.actionId)) return OK;
  if (match.status !== "in_progress") return fail(match.status === "countdown" ? "WRONG_ROUND" : "TOO_LATE");
  if (action.turn !== match.turn) return fail(action.turn === match.expiredTurn ? "TOO_LATE" : "WRONG_ROUND");
  if (seat !== match.turnSeat) return fail("NOT_YOUR_TURN");
  if (match.phase === "show") return fail("CARD_UNAVAILABLE");
  if (now > match.phaseEndsAt + RULES.lagMs) return fail("TOO_LATE");
  const card = match.cards[action.position];
  if (!card) return fail("INVALID");
  if (card.takenBy !== null || match.open.includes(action.position)) return fail("CARD_UNAVAILABLE");
  match.accepted[seat].push(action.actionId);
  match.open.push(action.position);
  match.idleTurns = 0;
  if (!match.seen.includes(card.wordId)) match.seen.push(card.wordId);
  if (match.open.length === 2) settlePair(match, seat, now);
  return OK;
};

const finish = (match: MemoryDuelMatch): DuelFinish => {
  const [a, b] = [pairsOf(match, 0), pairsOf(match, 1)];
  if (a + b === 0) return { endReason: "cancelled", winnerSeat: null };
  return { endReason: "finished", winnerSeat: a === b ? null : a > b ? 0 : 1 };
};

/** When the current wait is over; a turn also allows for the network. */
const dueAt = (match: MemoryDuelMatch): number => (match.phase === "turn" && !allTaken(match) ? match.phaseEndsAt + RULES.lagMs : match.phaseEndsAt);

export const memoryDuelRules: DuelGameRules<MemoryDuelMatch, MemoryDuelDeal, MemoryFlip> = {
  xpPerPoint: RULES.xpPerPair,
  validDeal: (deal) => deal.cards.length === RULES.pairs * 2,
  createMatch: (base, { cards, firstSeat, style }) => ({
    ...base,
    cards: cards.map((card) => ({ ...card, takenBy: null })),
    style,
    turn: 0,
    turnSeat: firstSeat,
    phase: "turn",
    open: [],
    idleTurns: 0,
    expiredTurn: null,
    seen: [],
    accepted: [[], []],
  }),
  open: (match, now) => {
    match.status = "in_progress";
    match.phaseEndsAt = now + RULES.turnMs;
  },
  act: flip,
  tick: (match, now) => {
    if (now < dueAt(match)) return null;
    if (allTaken(match)) return finish(match);
    if (match.phase === "turn") {
      // A card left open means this turn was not an idle one.
      if (match.open.length === 0) match.idleTurns += 1;
      match.expiredTurn = match.turn;
      if (match.idleTurns >= RULES.idleTurnsToEnd) return finish(match);
    }
    openTurn(match, otherSeat(match.turnSeat), now);
    return "changed";
  },
  nextDeadline: dueAt,
  hasPlay: (match) => match.seen.length > 0,
  scoreOf: pairsOf,
  view: memoryMatchView,
  record: (match) => {
    const words = match.cards.filter((card) => card.side === "word" && match.seen.includes(card.wordId));
    const seen = words.map((card) => card.wordId);
    const seatRecord = (seat: Seat) => ({ score: pairsOf(match, seat), seen, learned: [] });
    return {
      words: words.map((card) => ({ wordId: card.wordId, correct: SEATS.map((seat) => card.takenBy === seat) })),
      seats: [seatRecord(0), seatRecord(1)],
    };
  },
};

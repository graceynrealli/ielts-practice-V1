import type { DuelXp } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import { isoTime } from "../../duel/time";
import type { MemoryCardView, MemoryMatchView } from "./api";
import type { MemoryDuelCard, MemoryDuelMatch } from "./state";

/** Fields are listed one by one: a card that is down is its position and nothing else. */
const cardView = (match: MemoryDuelMatch, { side, text, takenBy }: MemoryDuelCard, position: number): MemoryCardView => {
  if (takenBy !== null) return { position, state: "taken", side, text, takenBy };
  return match.open.includes(position) ? { position, state: "up", side, text } : { position, state: "down" };
};

/** Sorted by word id, so the list reads the same for both; sent only once the match is over. */
const pairsView = (match: MemoryDuelMatch) =>
  match.cards
    .filter((card) => card.side === "word")
    .sort((a, b) => a.wordId.localeCompare(b.wordId))
    .map(({ wordId, text, takenBy }) => ({ word: text, meaningVi: match.cards.find((c) => c.wordId === wordId && c.side === "meaning")!.text, takenBy }));

/** What a player may see of a match: both see the same board. */
export const memoryMatchView = (match: MemoryDuelMatch, _seat: Seat, xp?: DuelXp): MemoryMatchView => ({
  matchId: match.matchId,
  status: match.status,
  style: match.style,
  turn: match.turn,
  turnSeat: match.turnSeat,
  phase: match.phase,
  deadlineAt: isoTime(match.phaseEndsAt),
  cards: match.status === "countdown" ? [] : match.cards.map((card, position) => cardView(match, card, position)),
  result:
    match.status === "countdown" || match.status === "in_progress"
      ? null
      : {
          winnerSeat: match.winnerSeat,
          endReason: match.endReason!,
          pairs: pairsView(match),
          ...(xp ?? { xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }),
        },
});

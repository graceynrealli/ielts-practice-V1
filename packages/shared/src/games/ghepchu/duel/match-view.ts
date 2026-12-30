import type { DuelXp } from "../../duel/rules";
import { SEATS, type Seat } from "../../duel/state";
import { isoTime as iso } from "../../duel/time";
import type { GhepChuPuzzle } from "../puzzle";
import { closedRounds, type DuelMatch } from "./state";

/** A puzzle without its answer. Fields are listed one by one so a new one is never sent by accident. */
const publicPuzzle = ({ length, meaningVi, pos, topic, slots, tiles, maxHints }: GhepChuPuzzle) => ({ length, meaningVi, pos, topic, slots, tiles, maxHints });

export const ghepChuMatchView = (match: DuelMatch, seat: Seat, xp?: DuelXp) => {
  // Not isRunning(): as a type guard it would leave `match` as never once the match is over.
  const running = match.status === "countdown" || match.status === "in_progress";
  const round = match.rounds[match.roundIndex]!;
  const puzzle = match.puzzles[match.roundIndex]!;
  const playing = running && match.status === "in_progress";
  const own = round.submissions[seat];
  return {
    matchId: match.matchId,
    status: match.status,
    roundIndex: match.roundIndex,
    total: match.puzzles.length,
    phase: match.phase,
    deadlineAt: iso(match.phaseEndsAt),
    puzzle: playing ? publicPuzzle(puzzle) : null,
    yourResult: playing && own ? { correct: own.correct, letters: own.letters } : null,
    openedHints: playing ? round.hints[seat].map(({ position, letter }) => ({ position, letter })) : [],
    reveal: playing && match.phase === "reveal"
      ? {
          word: puzzle.word,
          answers: SEATS.map((s) => ({ seat: s, letters: round.submissions[s]?.letters ?? null, correct: round.submissions[s]?.correct ?? false, ms: round.submissions[s]?.ms ?? null })),
        }
      : null,
    result: running
      ? null
      : {
          winnerSeat: match.winnerSeat,
          endReason: match.endReason!,
          words: match.rounds.slice(0, closedRounds(match)).map((r, i) => ({
            word: match.puzzles[i]!.word,
            meaningVi: match.puzzles[i]!.meaningVi,
            correct: SEATS.map((s) => r.submissions[s]?.correct ?? false),
          })),
          ...(xp ?? { xpAwarded: 0, dailyXpToday: 0, dailyCap: 0 }),
        },
  };
};

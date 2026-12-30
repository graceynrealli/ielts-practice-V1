import type { DuelAck, DuelErrorCode, DuelFinish, DuelGameRules } from "../../duel/rules";
import { SEATS, otherSeat, type Seat } from "../../duel/state";
import { readSelection } from "../grid";
import type { WordSearchClaim } from "./api";
import { WORDSEARCH_DUEL_RULES as RULES } from "./config";
import { allClaimed, claimOf, wordSearchScoreOf, type WordSearchDeal, type WordSearchDuelMatch } from "./state";
import { wordSearchMatchView } from "./view";

/** The Tìm từ duel (FEAT-030), plugged into the duel frame. */

const OK: DuelAck = { ok: true };
const fail = (code: DuelErrorCode): DuelAck => ({ ok: false, code });

const reverse = (text: string): string => [...text].reverse().join("");

/** When the clock alone ends the match; claiming the last word moves `phaseEndsAt` to that moment instead. */
const closesAt = (match: WordSearchDuelMatch): number => (allClaimed(match) ? match.phaseEndsAt : match.phaseEndsAt + RULES.lagMs);

const claim = (match: WordSearchDuelMatch, seat: Seat, { actionId, matchId, start, end }: WordSearchClaim, now: number): DuelAck => {
  if (match.matchId !== matchId || match.status === "countdown") return fail("WRONG_ROUND");
  // A resend gets the same answer, even after the match is over.
  if (match.claims.some((one) => one.seat === seat && one.actionId === actionId)) return OK;
  if (match.status !== "in_progress" || now > match.phaseEndsAt + RULES.lagMs) return fail("TOO_LATE");
  const text = readSelection({ size: match.cells.length, cells: match.cells, placements: [] }, start, end);
  const wordIndex = text === null ? -1 : match.words.findIndex(({ word }) => word === text || word === reverse(text));
  if (wordIndex < 0) return fail("NO_WORD");
  if (claimOf(match, wordIndex)) return fail("WORD_TAKEN");
  match.claims.push({ wordIndex, seat, actionId, start, end, at: now });
  if (allClaimed(match)) match.phaseEndsAt = now;
  return OK;
};

/** More words wins. On equal words, the one who got there first: not the one who made the latest claim. */
const finish = (match: WordSearchDuelMatch): DuelFinish => {
  const [a, b] = [wordSearchScoreOf(match, 0), wordSearchScoreOf(match, 1)];
  const latest = match.claims[match.claims.length - 1];
  const winnerSeat: Seat | null = a !== b ? (a > b ? 0 : 1) : latest ? otherSeat(latest.seat) : null;
  return { endReason: "finished", winnerSeat };
};

export const wordSearchDuelRules: DuelGameRules<WordSearchDuelMatch, WordSearchDeal, WordSearchClaim> = {
  xpPerPoint: RULES.xpPerWord,
  validDeal: (deal) => deal.words.length >= RULES.minWords,
  createMatch: (base, { level, cells, words }) => ({ ...base, level, cells, words, opened: false, claims: [] }),
  open: (match, now) => {
    match.status = "in_progress";
    match.opened = true;
    match.phaseEndsAt = now + RULES.matchMs;
  },
  act: claim,
  tick: (match, now) => (now < closesAt(match) ? null : finish(match)),
  nextDeadline: closesAt,
  // The extra second is for late claims only: a grace period still running at the deadline is not lost in it.
  clockEndsAt: (match) => match.phaseEndsAt,
  hasPlay: (match) => match.claims.length > 0,
  scoreOf: wordSearchScoreOf,
  view: wordSearchMatchView,
  record: (match) => {
    const words = match.opened ? match.words : [];
    const seen = words.map((word) => word.wordId);
    const seatRecord = (seat: Seat) => ({ score: wordSearchScoreOf(match, seat), seen, learned: [] });
    return {
      words: words.map(({ wordId }, i) => ({ wordId, correct: SEATS.map((seat) => claimOf(match, i)?.seat === seat) })),
      seats: [seatRecord(0), seatRecord(1)],
    };
  },
};

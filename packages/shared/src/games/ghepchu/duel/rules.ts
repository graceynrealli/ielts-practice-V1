import type { DuelAck, DuelErrorCode, DuelFinish, DuelGameRules } from "../../duel/rules";
import { SEATS, type Seat } from "../../duel/state";
import { isGhepChuSolved, type GhepChuPuzzle } from "../puzzle";
import { hintTarget } from "../rules";
import { GHEPCHU_DUEL_RULES as RULES } from "./config";
import { closedRounds, duelScoreOf, rightMsOf, type DuelMatch } from "./state";
import { ghepChuMatchView } from "./match-view";

/** The Ghép chữ duel (FEAT-024), plugged into the duel frame. */

type Turn = { actionId: string; matchId: string; roundIndex: number };
export type GhepChuAction = ({ type: "submit"; letters: string[] } & Turn) | ({ type: "hint"; filled: (string | null)[] } & Turn);

const OK: DuelAck = { ok: true };
const fail = (code: DuelErrorCode): DuelAck => ({ ok: false, code });

const openRound = (match: DuelMatch, index: number, now: number): void => {
  match.status = "in_progress";
  match.roundIndex = index;
  match.phase = "open";
  match.openedAt = now;
  match.phaseEndsAt = now + RULES.roundMs;
};

const reveal = (match: DuelMatch, now: number): void => {
  match.phase = "reveal";
  match.phaseEndsAt = now + RULES.revealMs;
};

const blanksOf = (puzzle: GhepChuPuzzle): number[] => puzzle.slots.flatMap((shown, position) => (shown === null ? [position] : []));

/** The match, when `action` is about its current open word. */
const openTurn = (match: DuelMatch, action: Turn, now: number): DuelMatch | DuelAck => {
  if (match.matchId !== action.matchId || action.roundIndex !== match.roundIndex) return fail("WRONG_ROUND");
  if (match.status !== "in_progress") return fail(match.status === "countdown" ? "WRONG_ROUND" : "TOO_LATE");
  if (match.phase !== "open" || now > match.phaseEndsAt + RULES.lagMs) return fail("TOO_LATE");
  return match;
};

/** The round an earlier action landed in, so a resend gets the same answer even after the word closed. */
const sentBefore = (match: DuelMatch, seat: Seat, action: Turn, kind: "submit" | "hint"): boolean => {
  const round = match.matchId === action.matchId ? match.rounds[action.roundIndex] : undefined;
  if (!round) return false;
  if (kind === "submit") return round.submissions[seat]?.actionId === action.actionId;
  return round.hints[seat].some((h) => h.actionId === action.actionId);
};

const submit = (current: DuelMatch, seat: Seat, action: Extract<GhepChuAction, { type: "submit" }>, now: number): DuelAck => {
  if (sentBefore(current, seat, action, "submit")) return OK;
  const match = openTurn(current, action, now);
  if ("ok" in match) return match;
  const round = match.rounds[match.roundIndex]!;
  if (round.submissions[seat]) return fail("ALREADY_SUBMITTED");
  const puzzle = match.puzzles[match.roundIndex]!;
  if (action.letters.length !== blanksOf(puzzle).length) return fail("INCOMPLETE");
  round.submissions[seat] = { actionId: action.actionId, letters: action.letters, correct: isGhepChuSolved(puzzle, puzzle.word, action.letters), ms: now - match.openedAt };
  // A player who dropped keeps their time on the word, so it closes early only when both have answered.
  if (round.submissions.every((one) => one !== null)) reveal(match, now);
  return OK;
};

const hint = (current: DuelMatch, seat: Seat, action: Extract<GhepChuAction, { type: "hint" }>, now: number): DuelAck => {
  if (sentBefore(current, seat, action, "hint")) return OK;
  if (current.matchId === action.matchId && current.rounds[action.roundIndex]?.wastedHints?.[seat].includes(action.actionId)) return fail("WORD_LIMIT");
  const match = openTurn(current, action, now);
  if ("ok" in match) return match;
  const round = match.rounds[match.roundIndex]!;
  if (round.submissions[seat]) return fail("ALREADY_SUBMITTED");
  const puzzle = match.puzzles[match.roundIndex]!;
  const opened = round.hints[seat];
  if (match.hintsLeft[seat] < 1) return fail("NO_HINTS");
  if (opened.length >= puzzle.maxHints) return fail("WORD_LIMIT");
  const placed = blanksOf(puzzle).map((position, i) => opened.find((h) => h.position === position)?.letter ?? action.filled[i] ?? null);
  const target = hintTarget(puzzle.word, puzzle.slots, placed);
  if (!target) {
    // Refusing for free would tell the player, at no cost, that at most one of their letters is wrong.
    (round.wastedHints ??= [[], []])[seat].push(action.actionId);
    match.hintsLeft[seat] -= 1;
    return fail("WORD_LIMIT");
  }
  opened.push({ actionId: action.actionId, ...target });
  match.hintsLeft[seat] -= 1;
  return OK;
};

const finish = (match: DuelMatch): DuelFinish => {
  const [a, b] = [duelScoreOf(match, 0), duelScoreOf(match, 1)];
  const [msA, msB] = [rightMsOf(match, 0), rightMsOf(match, 1)];
  const winnerSeat: Seat | null = a !== b ? (a > b ? 0 : 1) : msA !== msB ? (msA < msB ? 0 : 1) : null;
  return { endReason: "finished", winnerSeat };
};

export const ghepChuDuelRules: DuelGameRules<DuelMatch, GhepChuPuzzle[], GhepChuAction> = {
  xpPerPoint: RULES.xpPerWord,
  validDeal: (puzzles) => puzzles.length > 0,
  createMatch: (base, puzzles, now) => ({
    ...base,
    puzzles,
    roundIndex: 0,
    phase: "open",
    openedAt: now,
    rounds: puzzles.map(() => ({ submissions: [null, null], hints: [[], []] })),
    hintsLeft: [RULES.hintsPerMatch, RULES.hintsPerMatch],
  }),
  open: (match, now) => openRound(match, 0, now),
  act: (match, seat, action, now) => (action.type === "submit" ? submit(match, seat, action, now) : hint(match, seat, action, now)),
  tick: (match, now) => {
    if (match.phase === "open") {
      if (now < match.phaseEndsAt + RULES.lagMs) return null;
      reveal(match, now);
      return "changed";
    }
    if (now < match.phaseEndsAt) return null;
    if (match.roundIndex + 1 >= match.puzzles.length) return finish(match);
    openRound(match, match.roundIndex + 1, now);
    return "changed";
  },
  nextDeadline: (match) => (match.phase === "open" ? match.phaseEndsAt + RULES.lagMs : match.phaseEndsAt),
  hasPlay: (match) => match.rounds.some((round) => round.submissions.some((s) => s !== null)),
  // The word the one who stayed had already answered still counts for them.
  onForfeit: (match, stayed) => {
    if (match.status === "in_progress" && match.rounds[match.roundIndex]!.submissions[stayed]) match.phase = "reveal";
  },
  scoreOf: duelScoreOf,
  playerExtras: (match, seat) => ({
    submitted: Boolean(match && (match.status === "countdown" || match.status === "in_progress") && match.rounds[match.roundIndex]?.submissions[seat]),
    hintsLeft: match?.hintsLeft[seat] ?? RULES.hintsPerMatch,
  }),
  view: ghepChuMatchView,
  record: (match) => {
    const played = match.rounds.slice(0, closedRounds(match));
    const wordIds = match.puzzles.slice(0, played.length).map((p) => p.wordId);
    const seatRecord = (seat: Seat) => ({ score: duelScoreOf(match, seat), seen: wordIds, learned: wordIds.filter((_, i) => played[i]?.submissions[seat]?.correct) });
    return {
      words: played.map((round, i) => ({ wordId: wordIds[i]!, correct: SEATS.map((seat) => round.submissions[seat]?.correct ?? false) })),
      seats: [seatRecord(0), seatRecord(1)],
    };
  },
};

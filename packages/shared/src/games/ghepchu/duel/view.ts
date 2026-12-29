import type { GhepChuPuzzle } from "../puzzle";
import type { DuelView } from "./api";
import { GHEPCHU_DUEL_RULES as RULES } from "./config";
import { SEATS, closedRounds, isRunning, duelScoreOf, type DuelMatch, type DuelRoom, type Seat } from "./state";

export type DuelXp = { xpAwarded: number; dailyXpToday: number; dailyCap: number };

/** A puzzle without its answer. Fields are listed one by one so a new one is never sent by accident. */
const publicPuzzle = ({ length, meaningVi, pos, topic, slots, tiles, maxHints }: GhepChuPuzzle) => ({ length, meaningVi, pos, topic, slots, tiles, maxHints });

const iso = (ms: number): string => new Date(ms).toISOString();

const playersView = (room: DuelRoom) =>
  SEATS.flatMap((seat) => {
    const here = room.players[seat];
    const match = room.match;
    const gone = match?.players[seat];
    const nickname = here?.nickname ?? gone?.nickname;
    if (nickname === undefined) return [];
    return [{
      seat,
      nickname,
      owner: room.ownerSeat === seat,
      ready: here?.ready ?? false,
      connected: here?.connected ?? false,
      graceEndsAt: here && !here.connected && here.disconnectedAt !== null ? iso(here.disconnectedAt + RULES.graceMs) : null,
      score: match ? duelScoreOf(match, seat) : 0,
      submitted: Boolean(isRunning(match) && match.rounds[match.roundIndex]?.submissions[seat]),
      hintsLeft: match?.hintsLeft[seat] ?? RULES.hintsPerMatch,
    }];
  });

const matchView = (match: DuelMatch, seat: Seat, xp: DuelXp | undefined) => {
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

/** What one player may see. The server sends nothing else about a room. */
export const viewFor = (room: DuelRoom, seat: Seat, now: number, xp?: DuelXp): DuelView => ({
  version: room.version,
  serverNow: iso(now),
  you: seat,
  roomId: room.roomId,
  code: room.code,
  roomStatus: room.status,
  settings: room.settings,
  players: playersView(room),
  match: room.match ? matchView(room.match, seat, xp) : null,
});

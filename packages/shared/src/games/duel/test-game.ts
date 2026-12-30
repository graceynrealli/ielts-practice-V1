import type { BaseMatch, DuelRoomState, Seat } from "./state";
import { applyDuelRoom, createGameRoom, type DuelRoomAction } from "./engine";
import type { DuelAck, DuelGameRules } from "./rules";

/** A tiny game for testing the frame: score points until the clock runs out; `goal` points end it at once. */
export const TEST_GAME = { playMs: 10_000, goal: 3, extraMs: 500 } as const;

export type TestMatch = BaseMatch & { word: string; points: [number, number]; opened: boolean; forfeitSeenBy: Seat | null };
export type TestAction = { type: "score" };

export const testRules: DuelGameRules<TestMatch, { word: string }, TestAction> = {
  xpPerPoint: 1,
  validDeal: (deal) => deal.word !== "",
  createMatch: (base, deal) => ({ ...base, word: deal.word, points: [0, 0], opened: false, forfeitSeenBy: null }),
  open: (match, now) => {
    match.status = "in_progress";
    match.opened = true;
    match.phaseEndsAt = now + TEST_GAME.playMs;
  },
  act: (match, seat, _action, now): DuelAck => {
    if (match.status !== "in_progress") return { ok: false, code: "TOO_LATE" };
    match.points[seat] += 1;
    if (match.points[seat] >= TEST_GAME.goal) match.phaseEndsAt = now;
    return { ok: true };
  },
  tick: (match, now) => {
    if (now < match.phaseEndsAt) return null;
    const [a, b] = match.points;
    return { endReason: "finished", winnerSeat: a === b ? null : a > b ? 0 : 1 };
  },
  nextDeadline: (match) => match.phaseEndsAt,
  hasPlay: (match) => match.points[0] + match.points[1] > 0,
  onForfeit: (match, stayed) => { match.forfeitSeenBy = stayed; },
  scoreOf: (match, seat) => match.points[seat],
  playerExtras: (match, seat) => ({ extra: match ? match.points[seat] * 10 : -1 }),
  view: (match, seat, xp) => ({ matchId: match.matchId, status: match.status, seat, xp: xp ?? null }),
  record: (match) => ({
    words: [{ wordId: match.word, correct: [match.points[0] > 0, match.points[1] > 0] }],
    seats: [
      { score: match.points[0], seen: [match.word], learned: [] },
      { score: match.points[1], seen: [match.word], learned: [] },
    ],
  }),
};

/** A room of the test game that applies actions in place, so a test reads as a story. */
export class TestStory {
  now = 1_000;
  room: DuelRoomState<TestMatch> = createGameRoom({ game: "memory", roomId: "r1", code: "K7M2QX", settings: { topic: null }, userId: "ua", nickname: "A" }, this.now);

  do(action: DuelRoomAction<{ word: string }, TestAction>, after = 0): DuelAck {
    this.now += after;
    const step = applyDuelRoom(testRules, this.room, action, this.now);
    this.room = step.room;
    return step.ack;
  }

  lobby(): this {
    this.do({ type: "join", userId: "ub", nickname: "B" });
    this.do({ type: "connect", seat: 0 });
    this.do({ type: "connect", seat: 1 });
    this.do({ type: "ready", seat: 1, ready: true });
    return this;
  }

  started(): this {
    this.lobby();
    this.do({ type: "start", seat: 0, matchId: "m1", deal: { word: "w" } });
    this.do({ type: "tick" }, 3_000);
    return this;
  }

  score(seat: Seat): DuelAck {
    return this.do({ type: "act", seat, action: { type: "score" } });
  }
}

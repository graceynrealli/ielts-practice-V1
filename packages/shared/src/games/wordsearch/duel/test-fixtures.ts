import { expect } from "vitest";
import { DUEL_RULES } from "../../duel/config";
import { createGameRoom, type DuelRoomAction } from "../../duel/engine";
import { applyRoomAction, roomViewFor } from "../../duel/registry";
import type { DuelAck, DuelXp } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import type { WordSearchCell, WordSearchClaim, WordSearchDuelView } from "./api";
import type { WordSearchDeal, WordSearchDuelRoom } from "./state";

/** A hand-made 8x8 board: each word sits where `WHERE` says, every other cell is "z". */
export const WHERE: Record<string, { start: WordSearchCell; end: WordSearchCell }> = {
  bread: { start: [0, 0], end: [0, 4] },
  apple: { start: [1, 7], end: [5, 7] },
  lemon: { start: [6, 1], end: [6, 5] },
};

export const dealOf = (level: "easy" | "mid" = "easy"): WordSearchDeal => {
  const cells = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => "z"));
  for (const [word, { start, end }] of Object.entries(WHERE)) {
    [...word].forEach((letter, i) => {
      cells[start[0] + Math.sign(end[0] - start[0]) * i]![start[1] + Math.sign(end[1] - start[1]) * i] = letter;
    });
  }
  return { level, cells, words: Object.entries(WHERE).map(([word, at], i) => ({ wordId: `w${i}`, word, meaningVi: `nghĩa ${i}`, ...at })) };
};

/** A Tìm từ room that applies actions in place, so a test reads as a story. */
export class Story {
  now = 1_000;
  room = createGameRoom({ game: "wordsearch", roomId: "r1", code: "K7M2QX", settings: { topic: null }, userId: "ua", nickname: "A" }, this.now) as WordSearchDuelRoom;
  private ids = 0;

  do(action: DuelRoomAction<WordSearchDeal, WordSearchClaim>, after = 0): DuelAck {
    this.now += after;
    const step = applyRoomAction(this.room, action, this.now);
    this.room = step.room as WordSearchDuelRoom;
    return step.ack;
  }

  countdown(deal: WordSearchDeal = dealOf()): this {
    this.do({ type: "join", userId: "ub", nickname: "B" });
    this.do({ type: "connect", seat: 0 });
    this.do({ type: "connect", seat: 1 });
    this.do({ type: "ready", seat: 1, ready: true });
    expect(this.do({ type: "start", seat: 0, matchId: "m1", deal })).toEqual({ ok: true });
    return this;
  }

  started(deal: WordSearchDeal = dealOf()): this {
    this.countdown(deal);
    this.do({ type: "tick" }, DUEL_RULES.countdownMs);
    return this;
  }

  claimAt(seat: Seat, start: WordSearchCell, end: WordSearchCell, more: Partial<WordSearchClaim> = {}, after = 0): DuelAck {
    const actionId = `00000000-0000-4000-8000-${String(++this.ids).padStart(12, "0")}`;
    return this.do({ type: "act", seat, action: { actionId, matchId: "m1", start, end, ...more } }, after);
  }

  claim(seat: Seat, word: string, after = 0): DuelAck {
    return this.claimAt(seat, WHERE[word]!.start, WHERE[word]!.end, {}, after);
  }

  view(seat: Seat = 0, xp?: DuelXp): WordSearchDuelView {
    return roomViewFor(this.room, seat, this.now, xp) as WordSearchDuelView;
  }
}

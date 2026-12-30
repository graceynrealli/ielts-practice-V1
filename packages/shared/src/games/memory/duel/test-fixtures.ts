import { applyRoomAction } from "../../duel/registry";
import { createGameRoom, type DuelRoomAction } from "../../duel/engine";
import type { DuelAck } from "../../duel/rules";
import type { Seat } from "../../duel/state";
import type { MemoryDuelDeal, MemoryDuelRoom } from "./state";

/** A Lật thẻ room that applies actions in place, so a test reads as a story. Positions 2i and 2i+1 are pair i. */

export const WORDS = ["bread", "apple", "lemon", "grape", "pizza", "candy", "mango", "olive"];

export const testDeal = (firstSeat: Seat = 0): MemoryDuelDeal => ({
  cards: WORDS.flatMap((word, i) => [
    { cardId: `id${i}:word`, wordId: `id${i}`, side: "word" as const, text: word },
    { cardId: `id${i}:meaning`, wordId: `id${i}`, side: "meaning" as const, text: `nghĩa ${i}` },
  ]),
  firstSeat,
  style: "hive",
});

export class MemoryStory {
  now = 1_000;
  room = createGameRoom({ game: "memory", roomId: "r1", code: "K7M2QX", settings: { topic: null }, userId: "ua", nickname: "A" }, this.now) as MemoryDuelRoom;
  private actions = 0;

  do(action: DuelRoomAction, after = 0): DuelAck {
    this.now += after;
    const step = applyRoomAction(this.room, action, this.now);
    this.room = step.room as MemoryDuelRoom;
    return step.ack;
  }

  started(deal: MemoryDuelDeal = testDeal()): this {
    this.do({ type: "join", userId: "ub", nickname: "B" });
    this.do({ type: "connect", seat: 0 });
    this.do({ type: "connect", seat: 1 });
    this.do({ type: "ready", seat: 1, ready: true });
    this.do({ type: "start", seat: 0, matchId: "m1", deal });
    this.do({ type: "tick" }, 3_000);
    return this;
  }

  get match() {
    return this.room.match!;
  }

  nextId(): string {
    this.actions += 1;
    return `a${this.actions}`;
  }

  flip(seat: Seat, position: number, more: { actionId?: string; turn?: number; matchId?: string } = {}, after = 0): DuelAck {
    const action = { actionId: this.nextId(), matchId: this.match.matchId, turn: this.match.turn, position, ...more };
    return this.do({ type: "act", seat, action }, after);
  }

  /** The seat whose turn it is takes pair `i`, and the clock is moved if that was the last one. */
  take(i: number): void {
    const seat = this.match.turnSeat;
    this.flip(seat, 2 * i);
    this.flip(seat, 2 * i + 1);
  }

  /** A wrong pair, seen for its two seconds. */
  miss(first = 0, second = 2): void {
    const seat = this.match.turnSeat;
    this.flip(seat, first);
    this.flip(seat, second);
    this.do({ type: "tick" }, 2_000);
  }

  /** Lets the current turn run out, past the lag allowance. */
  timeOut(): void {
    this.do({ type: "tick" }, this.match.phaseEndsAt + 1_000 - this.now);
  }
}

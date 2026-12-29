import { createRng } from "../../core";
import { buildGhepChu, type GhepChuPuzzle } from "../puzzle";
import { applyDuel, createDuelRoom, type DuelAction, type DuelAck } from "./engine";
import type { DuelRoom, Seat } from "./state";

const WORDS = [["lemon", "quả chanh"], ["bread", "bánh mì"], ["sugar", "đường"]] as const;

export const puzzles = (count = 3): GhepChuPuzzle[] =>
  WORDS.slice(0, count).map(([word, meaningVi], i) => buildGhepChu({ id: `w${i}`, word, meaningVi, level: "A1" }, createRng(i + 1)));

/** The letters that solve a puzzle, one per blank. */
export const answerOf = (puzzle: GhepChuPuzzle): string[] => [...puzzle.word].filter((_, i) => puzzle.slots[i] === null);
export const wrongOf = (puzzle: GhepChuPuzzle): string[] => answerOf(puzzle).map(() => "z");

/** A room that applies actions in place, so a test reads as a story. */
export class Story {
  now = 1_000;
  room: DuelRoom = createDuelRoom({ roomId: "r1", code: "K7M2QX", topic: null, size: 10, userId: "ua", nickname: "Mầm 1111" }, this.now);
  private ids = 0;

  do(action: DuelAction, after = 0): DuelAck {
    this.now += after;
    const step = applyDuel(this.room, action, this.now);
    this.room = step.room;
    return step.ack;
  }

  id(): string { this.ids += 1; return `a${this.ids}`; }

  puzzle(): GhepChuPuzzle { return this.room.match!.puzzles[this.room.match!.roundIndex]!; }

  submit(seat: Seat, correct: boolean, after = 0, actionId = this.id()): DuelAck {
    const puzzle = this.puzzle();
    return this.do({ type: "submit", seat, actionId, matchId: this.room.match!.matchId, roundIndex: this.room.match!.roundIndex, letters: correct ? answerOf(puzzle) : wrongOf(puzzle) }, after);
  }

  lobby(): this {
    this.do({ type: "join", userId: "ub", nickname: "Mầm 2222" });
    this.do({ type: "connect", seat: 0 });
    this.do({ type: "connect", seat: 1 });
    this.do({ type: "ready", seat: 1, ready: true });
    return this;
  }

  started(count = 3): this {
    this.lobby();
    this.do({ type: "start", seat: 0, matchId: "m1", puzzles: puzzles(count) });
    this.do({ type: "tick" }, 3_000);
    return this;
  }
}

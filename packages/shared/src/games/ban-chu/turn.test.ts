import { describe, expect, it } from "vitest";
import { createRng } from "../core";
import { emptyBoard, rowCount } from "./board";
import { resolveTurn, type TurnState } from "./turn";
import { bubble, manyWords, rock, word } from "./test-fixtures";
import type { BanChuBubble } from "./types";

const turnWith = (bubbles: BanChuBubble[], extra: Partial<TurnState> = {}): TurnState => ({
  board: { ...emptyBoard(), bubbles, nextId: 1000 }, score: 0, combo: 0, bestCombo: 0, leftMs: 60_000, bomb: false, lives: 3, ...extra,
});
const fire = (turn: TurnState, hitId: number | null, ammo: string, end = { x: 195, y: 127 }) =>
  resolveTurn(turn, { hitId, end, ammo: word(ammo) }, manyWords, createRng(5));
const has = (turn: TurnState, id: number) => turn.board.bubbles.some((b) => b.id === id);
const types = (events: { type: string }[]) => events.map((e) => e.type);

// Row 0: 1,2 red; 3 blue. Row 1: 4 red. 3 keeps the ceiling after the reds pop.
const base = () => [bubble(1, 0, 0, 0), bubble(2, 0, 1, 0), bubble(3, 0, 4, 1), bubble(4, 1, 0, 0)];

describe("a right shot", () => {
  it("pops the colour cluster and pays 10 a bubble", () => {
    const { turn, ok } = fire(turnWith(base()), 1, "b1");
    expect(ok).toBe(true);
    expect([1, 2, 4].some((id) => has(turn, id))).toBe(false);
    expect(has(turn, 3)).toBe(true);
    expect([turn.score, turn.combo]).toEqual([30, 1]);
  });
  it("multiplies by the streak, capped at 5", () => {
    expect(fire(turnWith(base(), { combo: 1 }), 1, "b1").turn.score).toBe(60);
    expect(fire(turnWith(base(), { combo: 30 }), 1, "b1").turn.score).toBe(150);
  });
  it("drops loose bubbles for 20 each and leaves the clock alone", () => {
    const hanging = [bubble(1, 0, 0, 0), bubble(9, 0, 4, 1), bubble(5, 1, 0, 1), bubble(6, 2, 0, 2), bubble(7, 2, 1, 3)];
    const { turn, events } = fire(turnWith(hanging), 1, "b1");
    expect(turn.score).toBe(10 + 3 * 20);
    expect(turn.leftMs).toBe(60_000);
    expect(types(events)).toEqual(["hit", "popped", "dropped", "points"]);
  });
  it("earns a bomb on every 4th hit in a row", () => {
    const { turn, events } = fire(turnWith(base(), { combo: 3 }), 1, "b1");
    expect(turn.bomb).toBe(true);
    expect(types(events)).toContain("bombReady");
  });
  it("lets a bomb clear everything nearby, rocks included, and uses it up", () => {
    const { turn } = fire(turnWith([bubble(1, 0, 0, 0), rock(2, 0, 1), bubble(3, 0, 4, 1)], { bomb: true }), 1, "b1");
    expect(has(turn, 2)).toBe(false);
    expect(turn.bomb).toBe(false);
  });
  it("pays 500 for clearing the board and deals 4 new rows", () => {
    const { turn, events } = fire(turnWith([bubble(1, 0, 0, 0)]), 1, "b1");
    expect(turn.score).toBe(510);
    expect(rowCount(turn.board.bubbles)).toBe(4);
    expect(types(events)).toContain("boardCleared");
  });
});

describe("a wrong shot", () => {
  it("leaves a rock, breaks the streak, keeps the bomb and reveals the answer", () => {
    const { turn, ok, events } = fire(turnWith(base(), { combo: 2, bomb: true, score: 40 }), 3, "b1", { x: 291, y: 179 });
    expect(ok).toBe(false);
    expect([turn.combo, turn.score, turn.bomb]).toEqual([0, 40, true]);
    expect(turn.board.bubbles.find((b) => b.id === 1000)).toMatchObject({ word: null, color: -1 });
    expect(events[0]).toMatchObject({ type: "miss", answerBubbleId: 1 });
  });
  it("never pushes a row for missing: only the clock brings the ceiling down", () => {
    const fourRows = [...base(), bubble(5, 1, 4, 1), bubble(6, 2, 4, 1), bubble(7, 3, 4, 1)];
    let turn = turnWith(fourRows);
    for (let i = 0; i < 5; i += 1) {
      const shot = fire(turn, 3, "b1", { x: 291, y: 179 });
      expect(types(shot.events)).not.toContain("rowPushed");
      turn = shot.turn;
    }
    expect(Math.min(...turn.board.bubbles.map((b) => b.row))).toBe(Math.min(...fourRows.map((b) => b.row)));
    expect(turn.board.shift).toBe(turnWith(fourRows).board.shift);
  });
});

describe("after every shot", () => {
  it("keeps at least 4 rows", () => {
    expect(rowCount(fire(turnWith(base()), 1, "b1").turn.board.bubbles)).toBeGreaterThanOrEqual(4);
  });
  const tall = () => Array.from({ length: 10 }, (_, row) => bubble(100 + row, row, 0, row % 2 ? 1 : 2));
  it("cuts the board at the line and costs a heart, not time", () => {
    const { turn, events } = fire(turnWith(tall()), 100, "b101");
    expect(rowCount(turn.board.bubbles)).toBeLessThanOrEqual(8);
    expect([turn.lives, turn.leftMs]).toEqual([2, 60_000]);
    expect(types(events)).toContain("deadline");
  });
  it("drops what only hung from the rows cut at the line", () => {
    const chain = Array.from({ length: 10 }, (_, row) => bubble(100 + row, row, 0, row % 2 ? 1 : 2));
    const bridge = [1, 2, 3, 4].map((col) => bubble(200 + col, 8, col, 3));
    const { turn } = fire(turnWith([...chain, ...bridge, bubble(300, 7, 4, 0)]), 100, "b101");
    expect(has(turn, 300)).toBe(false);
  });
  it("crumbles rocks when no word can be reached", () => {
    const wall = [0, 1, 2, 3, 4].map((col) => rock(10 + col, 1, col));
    const floor = [0, 1, 2, 3, 4, 5].map((col) => rock(20 + col, 2, col));
    const sealed = [bubble(1, 0, 2, 0), ...wall, ...floor, ...[0, 1, 2, 3, 4].map((col) => rock(30 + col, 3, col))];
    const { turn, events } = fire(turnWith(sealed), 20, "b1", { x: 35, y: 290 });
    expect(types(events)).toContain("rocksCrumbled");
    expect(turn.board.bubbles.every((b) => b.word !== null)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { createRng } from "../core";
import { blastArea, cluster, crumbleRocks, emptyBoard, fillToMinRows, freeCell, pushRow, rowCount, splitFloating } from "./board";
import { cellCenter } from "./geometry";
import { bubble, manyWords, rock } from "./test-fixtures";

const ids = (list: readonly { id: number }[]) => list.map((b) => b.id).sort((a, b) => a - b);

describe("rows", () => {
  it("pushes the board down and alternates the row length", () => {
    const rng = createRng(1);
    const one = pushRow(emptyBoard(), manyWords, rng);
    const two = pushRow(one, manyWords, rng);
    expect(one.bubbles.filter((b) => b.row === 0)).toHaveLength(5);
    expect(two.bubbles.filter((b) => b.row === 0)).toHaveLength(6);
    expect(two.bubbles.filter((b) => b.row === 1)).toHaveLength(5);
    expect(rowCount(two.bubbles)).toBe(2);
  });
  it("does not change the board it was given", () => {
    const board = emptyBoard();
    pushRow(board, manyWords, createRng(1));
    expect(board).toEqual(emptyBoard());
  });
  it("never shows a word twice and reuses words once the batch runs out", () => {
    const rng = createRng(2);
    const board = fillToMinRows(emptyBoard(), manyWords.slice(0, 30), rng);
    const names = board.bubbles.map((b) => b.word?.word);
    expect(new Set(names).size).toBe(names.length);
    expect(rowCount(board.bubbles)).toBe(4);
  });
  it("leaves cells empty when there is no unused word left", () => {
    const board = pushRow(emptyBoard(), manyWords.slice(0, 3), createRng(3));
    expect(board.bubbles).toHaveLength(3);
  });
});

describe("groups", () => {
  // Row 0: 1(red) 2(red) 3(blue); row 1 (short, indented): 4(red) under 1-2.
  const list = [bubble(1, 0, 0, 0), bubble(2, 0, 1, 0), bubble(3, 0, 2, 1), bubble(4, 1, 0, 0)];

  it("collects touching bubbles of the same colour", () => {
    expect(ids(cluster(list, 0, list[0]!))).toEqual([1, 2, 4]);
  });
  it("finds the bubbles no longer hanging from the ceiling, rocks included", () => {
    const { held, fallen } = splitFloating([bubble(1, 0, 0, 0), bubble(2, 2, 4, 0), rock(3, 3, 4)], 0);
    expect([ids(held), ids(fallen)]).toEqual([[1], [2, 3]]);
  });
  it("takes everything closer than 140 to a bomb, rocks too", () => {
    const row = [0, 1, 2, 3, 4].map((col) => (col === 1 ? rock(col, 0, col) : bubble(col, 0, col, col % 4)));
    expect(ids(blastArea(row, 0, row[0]!))).toEqual([0, 1, 2]);
  });
});

describe("freeCell", () => {
  it("picks the empty neighbour closest to where the shot stopped", () => {
    const hit = bubble(1, 0, 2, 0);
    const center = cellCenter(hit, 0);
    expect(freeCell([hit], 0, hit, { x: center.x + 20, y: center.y + 48 })).toEqual({ row: 1, col: 2 });
  });
  it("uses the first row when the shot reached the ceiling", () => {
    expect(freeCell([bubble(1, 0, 0, 0)], 0, null, { x: 40, y: 127 })).toEqual({ row: 0, col: 1 });
  });
});

describe("crumbleRocks", () => {
  it("removes rocks and whatever was hanging on them", () => {
    const board = { ...emptyBoard(), bubbles: [bubble(1, 0, 0, 0), rock(2, 0, 4), bubble(3, 1, 4, 0)] };
    expect(ids(crumbleRocks(board).bubbles)).toEqual([1]);
  });
});

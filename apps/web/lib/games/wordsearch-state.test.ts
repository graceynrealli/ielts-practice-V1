import type { WordSearchRound } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { cellAt, formatClock, initialSearch, isComplete, isDrag, pressCell, releasePress, selectLine, takeHint } from "./wordsearch-state";

/** cat on row 0, dog on row 2, the rest is filler. */
const grid: Pick<WordSearchRound, "size" | "cells" | "words" | "entries"> = {
  size: 4,
  cells: [["c", "a", "t", "x"], ["x", "x", "x", "x"], ["d", "o", "g", "x"], ["x", "x", "x", "x"]],
  words: ["cat", "dog"],
  entries: [
    { word: "cat", meaningVi: "con mèo", exampleEn: "A cat.", row: 0, col: 0 },
    { word: "dog", meaningVi: "con chó", exampleEn: "A dog.", row: 2, col: 0 },
  ],
};

describe("selectLine", () => {
  it("counts a word read forwards or backwards", () => {
    expect(selectLine(initialSearch, grid, [0, 0], [0, 2])).toMatchObject({ outcome: "found", word: "cat" });
    const back = selectLine(initialSearch, grid, [0, 2], [0, 0]);
    expect(back).toMatchObject({ outcome: "found", word: "cat", text: "tac" });
    expect(back.state.found).toEqual([{ word: "cat", from: [0, 2], to: [0, 0] }]);
  });

  it("does not count a found word twice", () => {
    const first = selectLine(initialSearch, grid, [0, 0], [0, 2]).state;
    const again = selectLine(first, grid, [0, 2], [0, 0]);
    expect(again).toMatchObject({ outcome: "again", word: "cat" });
    expect(again.state).toBe(first);
  });

  it("snaps a slightly slanted drag to the straight line", () => {
    expect(selectLine(initialSearch, grid, [0, 0], [1, 3])).toMatchObject({ text: "catx", cells: [[0, 0], [0, 1], [0, 2], [0, 3]] });
  });

  it("reports a wrong line and ignores a single cell", () => {
    expect(selectLine(initialSearch, grid, [1, 0], [1, 2])).toMatchObject({ outcome: "miss", text: "xxx" });
    expect(selectLine(initialSearch, grid, [1, 0], [1, 0]).outcome).toBe("none");
  });

  it("is complete once every word is found", () => {
    const one = selectLine(initialSearch, grid, [0, 0], [0, 2]).state;
    expect(isComplete(one, grid)).toBe(false);
    expect(isComplete(selectLine(one, grid, [2, 0], [2, 2]).state, grid)).toBe(true);
  });
});

describe("takeHint", () => {
  it("points at a word that is not found yet", () => {
    const one = selectLine(initialSearch, grid, [0, 0], [0, 2]).state;
    const hint = takeHint(one, grid);
    expect(hint.entry?.word).toBe("dog");
    expect(hint.state.helped).toEqual(["dog"]);
  });

  it("counts the same word once and gives nothing when all are found", () => {
    const once = takeHint(initialSearch, grid).state;
    expect(takeHint(once, grid).state.helped).toEqual(["cat"]);
    const all = selectLine(selectLine(once, grid, [0, 0], [0, 2]).state, grid, [2, 0], [2, 2]).state;
    expect(takeHint(all, grid).entry).toBeNull();
  });
});

describe("gestures", () => {
  it("is a drag only past half a cell (AC11)", () => {
    expect(isDrag(19, 0, 40)).toBe(false);
    expect(isDrag(21, 0, 40)).toBe(true);
    expect(isDrag(15, 15, 40)).toBe(true);
  });

  it("first tap holds the letter, second tap closes the word", () => {
    const first = releasePress(pressCell([0, 0]), null);
    expect(first).toEqual({ kind: "anchor", cell: [0, 0] });
    expect(releasePress(pressCell([0, 2]), [0, 0])).toEqual({ kind: "select", from: [0, 0], to: [0, 2] });
    expect(releasePress(pressCell([0, 0]), [0, 0])).toEqual({ kind: "clear" });
  });

  it("a drag selects from where the finger went down, forgetting a held letter", () => {
    const press = { down: [2, 0] as [number, number], at: [2, 2] as [number, number], moved: true };
    expect(releasePress(press, [0, 0])).toEqual({ kind: "select", from: [2, 0], to: [2, 2] });
    expect(releasePress({ ...press, at: [2, 0] }, null)).toEqual({ kind: "clear" });
  });

  it("keeps a finger outside the board on the edge cell", () => {
    expect(cellAt(-5, 130, 100, 4)).toEqual([3, 0]);
    expect(cellAt(60, 30, 100, 4)).toEqual([1, 2]);
  });
});

describe("formatClock", () => {
  it("shows minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(75)).toBe("1:15");
  });
});

import { describe, expect, it } from "vitest";
import { applyHint, filled, filledSlots, initBoard, isFull, keepCorrect, letterAt, place, unplace } from "./board";

// "coffee" with "o" and the last "e" shown: blanks c f f e.
const puzzle = { slots: [null, "o", null, null, null, "e"], tiles: ["f", "c", "e", "f", "z", "q"] };
const put = (...tiles: number[]) => tiles.reduce((board, tile) => place(board, tile), initBoard(puzzle));

describe("ghép chữ board", () => {
  it("fills blanks in order and refuses a used tile", () => {
    const board = put(1, 0, 0);
    expect(filledSlots(board)).toEqual(["c", "f", null, null]);
    expect(isFull(board)).toBe(false);
    expect(letterAt(board, 1)).toBe("o");
    expect(filled(put(1, 0, 3, 2))).toEqual(["c", "f", "f", "e"]);
  });
  it("takes a tile back", () => {
    expect(filledSlots(unplace(put(1, 0), 0))).toEqual([null, "f", null, null]);
  });
  it("returns only the wrong letters to the tray", () => {
    expect(filledSlots(keepCorrect(put(1, 4, 3, 0), "coffee"))).toEqual(["c", null, "f", null]);
  });
  it("locks a hinted letter, taking the tile from a wrong slot when needed", () => {
    // Both f tiles are used, one of them wrongly in the first blank.
    const board = applyHint(put(0, 3), { position: 3, letter: "f" }, "coffee");
    expect(letterAt(board, 3)).toBe("f");
    expect(filledSlots(board)).toEqual([null, "f", "f", null]);
    expect(unplace(board, 3)).toBe(board);
  });
});

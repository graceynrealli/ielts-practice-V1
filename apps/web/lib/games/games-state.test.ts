import { describe, expect, it } from "vitest";
import { buildGhepChu, createRng, type GameWord } from "@ielts/shared";
import { clearBoard, filledLetters, initialBoard, isBoardFull, placeTile, removeFromSlot } from "./ghepchu-state";

const words: GameWord[] = ["house", "water", "money"].map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${word}`, level: "A1" }));

describe("ghép chữ board", () => {
  const puzzle = buildGhepChu(words[0]!, createRng(3));
  it("fills empty slots in order, refuses a used tile, and can take a tile back", () => {
    let b = initialBoard(puzzle);
    const empties = puzzle.slots.filter((s) => s === null).length;
    for (let t = 0; t < puzzle.tiles.length; t += 1) b = placeTile(b, t);
    expect(isBoardFull(b)).toBe(true);
    expect(filledLetters(b)).toHaveLength(empties);
    expect(placeTile(b, 0)).toBe(b);
    const firstEmpty = puzzle.slots.findIndex((s) => s === null);
    b = removeFromSlot(b, firstEmpty);
    expect(isBoardFull(b)).toBe(false);
    expect(removeFromSlot(b, puzzle.slots.findIndex((s) => s !== null))).toBe(b);
    expect(clearBoard(b).placed.every((p) => p === null)).toBe(true);
  });
});

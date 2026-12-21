import { describe, expect, it } from "vitest";
import { buildGhepChu, buildMemoryDeck, buildWordSearch, createRng, type GameWord } from "@ielts/shared";
import { clearBoard, filledLetters, initialBoard, isBoardFull, placeTile, removeFromSlot } from "./ghepchu-state";
import { initialMemory, isMemoryDone, memoryReducer } from "./memory-state";
import { cellsBetween, wordAt } from "./wordsearch-state";

const words: GameWord[] = ["house", "water", "money"].map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${word}`, level: "A1" }));

describe("memory reducer", () => {
  const deck = buildMemoryDeck(words, createRng(1));
  const find = (wordId: string, side: "word" | "meaning") => deck.find((c) => c.wordId === wordId && c.side === side)!.cardId;
  it("matches a pair, counts one move, keeps nothing open", () => {
    let s = initialMemory(deck);
    s = memoryReducer(s, { type: "flip", cardId: find("w0", "word") });
    expect(s.open).toHaveLength(1);
    s = memoryReducer(s, { type: "flip", cardId: find("w0", "meaning") });
    expect(s).toMatchObject({ open: [], matched: ["w0"], moves: 1, locked: false });
  });
  it("locks on a miss until hide, and ignores flips meanwhile", () => {
    let s = initialMemory(deck);
    s = memoryReducer(s, { type: "flip", cardId: find("w0", "word") });
    s = memoryReducer(s, { type: "flip", cardId: find("w1", "meaning") });
    expect(s.locked).toBe(true);
    expect(memoryReducer(s, { type: "flip", cardId: find("w2", "word") })).toBe(s);
    s = memoryReducer(s, { type: "hide" });
    expect(s).toMatchObject({ open: [], locked: false, moves: 1 });
  });
  it("ignores flipping the same card twice and is done when all pairs match", () => {
    let s = initialMemory(deck);
    s = memoryReducer(s, { type: "flip", cardId: find("w0", "word") });
    expect(memoryReducer(s, { type: "flip", cardId: find("w0", "word") })).toBe(s);
    let done = initialMemory(deck);
    for (const w of ["w0", "w1", "w2"]) {
      done = memoryReducer(done, { type: "flip", cardId: find(w, "word") });
      done = memoryReducer(done, { type: "flip", cardId: find(w, "meaning") });
    }
    expect(isMemoryDone(done)).toBe(true);
    expect(done.moves).toBe(3);
  });
});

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

describe("word search selection", () => {
  const grid = buildWordSearch(words.map((w) => w.word), 8, createRng(4))!;
  const round = { size: grid.size, cells: grid.cells, words: words.map((w) => w.word) };
  it("recognises a placed word from either end", () => {
    const p = grid.placements[0]!;
    const start: [number, number] = [p.row, p.col];
    const end: [number, number] = [p.row + p.dRow * (p.word.length - 1), p.col + p.dCol * (p.word.length - 1)];
    expect(wordAt(round, start, end)).toBe(p.word);
    expect(wordAt(round, end, start)).toBe(p.word);
    expect(cellsBetween(start, end)).toHaveLength(p.word.length);
  });
  it("returns null for a crooked selection", () => {
    expect(wordAt(round, [0, 0], [1, 3])).toBeNull();
  });
});

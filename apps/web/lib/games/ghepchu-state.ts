import type { GhepChuPuzzle } from "@ielts/shared";

/** One word of Ghép chữ: which tray tile sits in which empty slot. */
export type GhepChuBoard = {
  puzzle: GhepChuPuzzle;
  /** For each position of the word: tile index placed there, or null (revealed slots always null). */
  placed: (number | null)[];
};

export const initialBoard = (puzzle: GhepChuPuzzle): GhepChuBoard => ({ puzzle, placed: puzzle.slots.map(() => null) });

const emptySlots = (board: GhepChuBoard): number[] => board.puzzle.slots.flatMap((slot, i) => (slot === null && board.placed[i] === null ? [i] : []));

/** Puts a tray tile into the first empty slot. Does nothing when the tile is used or no slot is free. */
export const placeTile = (board: GhepChuBoard, tileIndex: number): GhepChuBoard => {
  if (board.placed.includes(tileIndex)) return board;
  const slot = emptySlots(board)[0];
  if (slot === undefined) return board;
  return { ...board, placed: board.placed.map((value, i) => (i === slot ? tileIndex : value)) };
};

/** Takes the tile back out of a slot. */
export const removeFromSlot = (board: GhepChuBoard, slotIndex: number): GhepChuBoard =>
  board.puzzle.slots[slotIndex] !== null ? board : { ...board, placed: board.placed.map((value, i) => (i === slotIndex ? null : value)) };

export const isBoardFull = (board: GhepChuBoard): boolean => emptySlots(board).length === 0;

/** Letters in the empty slots, in slot order: exactly what the API checks. */
export const filledLetters = (board: GhepChuBoard): string[] =>
  board.puzzle.slots.flatMap((slot, i) => {
    const tile = board.placed[i];
    return slot === null && tile !== null && tile !== undefined ? [board.puzzle.tiles[tile] as string] : [];
  });

export const clearBoard = (board: GhepChuBoard): GhepChuBoard => initialBoard(board.puzzle);

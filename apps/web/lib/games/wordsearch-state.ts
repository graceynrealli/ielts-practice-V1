import type { WordSearchRound } from "@ielts/shared";
import { readSelection } from "@ielts/shared";

export type Cell = [number, number];

/** The word a straight selection spells, if it is one of the round's words (also read backwards). */
export const wordAt = (grid: Pick<WordSearchRound, "size" | "cells" | "words">, start: Cell, end: Cell): string | null => {
  const text = readSelection({ size: grid.size, cells: grid.cells, placements: [] }, start, end);
  if (text === null) return null;
  const reversed = [...text].reverse().join("");
  return grid.words.find((w) => w === text || w === reversed) ?? null;
};

/** Every cell between start and end on a straight line (for colouring a found word). */
export const cellsBetween = (start: Cell, end: Cell): Cell[] => {
  const dRow = Math.sign(end[0] - start[0]);
  const dCol = Math.sign(end[1] - start[1]);
  const steps = Math.max(Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1]));
  return Array.from({ length: steps + 1 }, (_, i): Cell => [start[0] + dRow * i, start[1] + dCol * i]);
};

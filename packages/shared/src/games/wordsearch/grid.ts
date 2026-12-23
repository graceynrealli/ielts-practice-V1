import type { Rng } from "../core";
import { ALPHABET } from "../core/alphabet";

export type Placement = { word: string; row: number; col: number; dRow: number; dCol: number };
export type WordSearchGrid = { size: number; cells: string[][]; placements: Placement[] };

const DIRECTIONS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0]];

export const buildWordSearch = (words: readonly string[], size: number, rng: Rng): WordSearchGrid | null => {
  const cells: (string | null)[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => null));
  const placements: Placement[] = [];
  const longestFirst = [...words].sort((a, b) => b.length - a.length);
  for (const word of longestFirst) {
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt += 1) {
      const dir = DIRECTIONS[Math.floor(rng() * DIRECTIONS.length)] as readonly [number, number];
      const [dRow, dCol] = dir;
      const row = Math.floor(rng() * size);
      const col = Math.floor(rng() * size);
      const endRow = row + dRow * (word.length - 1);
      const endCol = col + dCol * (word.length - 1);
      if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
      const fits = [...word].every((ch, i) => {
        const cell = (cells[row + dRow * i] as (string | null)[])[col + dCol * i];
        return cell === null || cell === ch;
      });
      if (!fits) continue;
      [...word].forEach((ch, i) => {
        (cells[row + dRow * i] as (string | null)[])[col + dCol * i] = ch;
      });
      placements.push({ word, row, col, dRow, dCol });
      placed = true;
    }
    if (!placed) return null;
  }
  const filled = cells.map((line) => line.map((cell) => cell ?? (ALPHABET[Math.floor(rng() * ALPHABET.length)] as string)));
  return { size, cells: filled, placements };
};

/** The word spelled by a straight selection from start to end, or null when it is not a straight line. */
export const readSelection = (grid: WordSearchGrid, start: [number, number], end: [number, number]): string | null => {
  const dRow = Math.sign(end[0] - start[0]);
  const dCol = Math.sign(end[1] - start[1]);
  const steps = Math.max(Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1]));
  if (steps > 0 && Math.abs(end[0] - start[0]) !== 0 && Math.abs(end[1] - start[1]) !== 0 && Math.abs(end[0] - start[0]) !== Math.abs(end[1] - start[1])) return null;
  let text = "";
  for (let i = 0; i <= steps; i += 1) {
    const row = grid.cells[start[0] + dRow * i];
    const ch = row?.[start[1] + dCol * i];
    if (ch === undefined) return null;
    text += ch;
  }
  return text;
};

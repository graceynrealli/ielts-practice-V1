import type { Rng } from "../core";
import type { Direction } from "./levels";
import { findRude } from "./rude";

export type Placement = { word: string; row: number; col: number; dRow: number; dCol: number };
export type WordSearchGrid = { size: number; cells: string[][]; placements: Placement[] };

/** Used when no level is given. */
const DIRECTIONS: readonly Direction[] = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0]];
/** Mixed into the filler so the gaps are not made of the hidden words' letters only. */
const COMMON_LETTERS = "aeiounrst";
const LAYOUT_ATTEMPTS = 20;
const REFILL_ATTEMPTS = 100;

const buildLayout = (words: readonly string[], size: number, rng: Rng, directions: readonly Direction[]): WordSearchGrid | null => {
  const cells: (string | null)[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => null));
  const placements: Placement[] = [];
  const longestFirst = [...words].sort((a, b) => b.length - a.length);
  for (const word of longestFirst) {
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt += 1) {
      const dir = directions[Math.floor(rng() * directions.length)] as Direction;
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
  // Filler looks like the hidden words, so the answers do not stand out.
  const filler = words.join("") + COMMON_LETTERS;
  const draw = (): string => filler[Math.floor(rng() * filler.length)] as string;
  const filled = cells.map((line) => line.map((cell) => cell ?? draw()));
  // Redraw the filler letters of any rude string; one made of hidden letters only needs a new layout.
  for (let attempt = 0; attempt < REFILL_ATTEMPTS; attempt += 1) {
    const rude = findRude(filled, placements);
    if (!rude) return { size, cells: filled, placements };
    const free = rude.filter(([row, col]) => cells[row]?.[col] === null);
    if (free.length === 0) return null;
    for (const [row, col] of free) (filled[row] as string[])[col] = draw();
  }
  return null;
};

export const buildWordSearch = (words: readonly string[], size: number, rng: Rng, directions: readonly Direction[] = DIRECTIONS): WordSearchGrid | null => {
  for (let attempt = 0; attempt < LAYOUT_ATTEMPTS; attempt += 1) {
    const grid = buildLayout(words, size, rng, directions);
    if (grid) return grid;
  }
  return null;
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

/** Cells picked by a drag from start towards end: snapped to the nearest of 8 directions and kept on the board. */
export const snapSelection = (start: [number, number], end: [number, number], size: number): [number, number][] => {
  const rows = end[0] - start[0];
  const cols = end[1] - start[1];
  if (rows === 0 && cols === 0) return [start];
  const angle = Math.round(Math.atan2(rows, cols) / (Math.PI / 4)) * (Math.PI / 4);
  const dRow = Math.round(Math.sin(angle));
  const dCol = Math.round(Math.cos(angle));
  const diagonal = dRow !== 0 && dCol !== 0;
  const steps = diagonal ? Math.round((Math.abs(rows) + Math.abs(cols)) / 2) : Math.max(Math.abs(rows), Math.abs(cols));
  const line = Array.from({ length: steps + 1 }, (_, i): [number, number] => [start[0] + dRow * i, start[1] + dCol * i]);
  return line.filter(([row, col]) => row >= 0 && row < size && col >= 0 && col < size);
};

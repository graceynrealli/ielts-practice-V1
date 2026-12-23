import { snapSelection, type WordSearchEntry, type WordSearchRound } from "@ielts/shared";

export type Cell = [number, number];
export type Found = { word: string; from: Cell; to: Cell };
export type SearchState = { found: Found[]; helped: string[] };
/** A finger or mouse button that is still down. */
export type Press = { down: Cell; at: Cell; moved: boolean };
export type Release = { kind: "anchor"; cell: Cell } | { kind: "select"; from: Cell; to: Cell } | { kind: "clear" };
export type Selection = { state: SearchState; outcome: "found" | "again" | "miss" | "none"; word: string | null; text: string; cells: Cell[] };

/** A finger that travels less than this share of a cell is still a tap (AC11). */
const DRAG_THRESHOLD_CELLS = 0.5;

export const initialSearch: SearchState = { found: [], helped: [] };

export const sameCell = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];

export const spell = (cells: string[][], line: readonly Cell[]): string => line.map(([r, c]) => cells[r]?.[c] ?? "").join("");

/** A selection from one cell towards another; it also counts when the word is read backwards. */
export const selectLine = (state: SearchState, grid: Pick<WordSearchRound, "size" | "cells" | "words">, from: Cell, to: Cell): Selection => {
  const line = snapSelection(from, to, grid.size);
  const text = spell(grid.cells, line);
  if (line.length < 2) return { state, outcome: "none", word: null, text, cells: line };
  const reversed = [...text].reverse().join("");
  const word = grid.words.find((w) => w === text || w === reversed) ?? null;
  if (word === null) return { state, outcome: "miss", word, text, cells: line };
  if (state.found.some((f) => f.word === word)) return { state, outcome: "again", word, text, cells: line };
  const next = { ...state, found: [...state.found, { word, from, to: line[line.length - 1] as Cell }] };
  return { state: next, outcome: "found", word, text, cells: line };
};

export const isComplete = (state: SearchState, grid: Pick<WordSearchRound, "words">): boolean => grid.words.length > 0 && state.found.length === grid.words.length;

/** The first word still hidden; asking again for the same word is not a second hint. */
export const takeHint = (state: SearchState, grid: Pick<WordSearchRound, "entries">): { state: SearchState; entry: WordSearchEntry | null } => {
  const entry = grid.entries.find((e) => !state.found.some((f) => f.word === e.word)) ?? null;
  if (!entry || state.helped.includes(entry.word)) return { state, entry };
  return { state: { ...state, helped: [...state.helped, entry.word] }, entry };
};

export const isDrag = (dx: number, dy: number, cellSize: number): boolean => Math.hypot(dx, dy) > cellSize * DRAG_THRESHOLD_CELLS;

/** The cell under a point measured from the board's top left corner, kept on the board. */
export const cellAt = (x: number, y: number, boardSize: number, size: number): Cell => {
  const index = (v: number): number => Math.max(0, Math.min(size - 1, Math.floor((v / boardSize) * size)));
  return [index(y), index(x)];
};

export const pressCell = (cell: Cell): Press => ({ down: cell, at: cell, moved: false });

/** `anchor` is the first letter of a word picked by tapping both ends. */
export const releasePress = (press: Press, anchor: Cell | null): Release => {
  if (press.moved) return sameCell(press.down, press.at) ? { kind: "clear" } : { kind: "select", from: press.down, to: press.at };
  if (!anchor) return { kind: "anchor", cell: press.down };
  return sameCell(anchor, press.down) ? { kind: "clear" } : { kind: "select", from: anchor, to: press.down };
};

export const formatClock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

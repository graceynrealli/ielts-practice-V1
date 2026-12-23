/** Reading a picked line on a Tìm từ board dealt by the API. */
import type { WordSearchEntry, WordSearchRound } from "@ielts/shared";

export type BoardCell = [number, number];

export const spell = (round: WordSearchRound, cells: readonly BoardCell[]): string => cells.map(([r, c]) => round.cells[r]?.[c] ?? "").join("");

/** The word not found yet that the selected line spells, read from either end. */
export const findWord = (round: WordSearchRound, found: readonly string[], cells: readonly BoardCell[]): WordSearchEntry | null => {
  const text = spell(round, cells);
  const reversed = [...text].reverse().join("");
  return round.entries.find((e) => !found.includes(e.word) && (e.word === text || e.word === reversed)) ?? null;
};

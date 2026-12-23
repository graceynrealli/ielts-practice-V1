import { z } from "zod";

export const wordSearchLevelSchema = z.enum(["easy", "mid", "hard"]);
export type WordSearchLevel = z.infer<typeof wordSearchLevelSchema>;

/** A step on the board as [row, column]. */
export type Direction = readonly [number, number];

const RIGHT: Direction = [0, 1];
const DOWN: Direction = [1, 0];
const DOWN_RIGHT: Direction = [1, 1];
const UP_RIGHT: Direction = [-1, 1];
const LEFT: Direction = [0, -1];
const UP: Direction = [-1, 0];
const UP_LEFT: Direction = [-1, -1];
const DOWN_LEFT: Direction = [1, -1];

export const WORD_SEARCH_LEVELS: Record<WordSearchLevel, { size: number; count: number; directions: readonly Direction[] }> = {
  easy: { size: 8, count: 5, directions: [RIGHT, DOWN] },
  mid: { size: 9, count: 6, directions: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT] },
  hard: { size: 10, count: 8, directions: [RIGHT, DOWN, DOWN_RIGHT, UP_RIGHT, LEFT, UP, UP_LEFT, DOWN_LEFT] },
};

/** What the word list shows before the word is found. */
export const clueFor = (level: WordSearchLevel, word: string): string => {
  if (level === "easy") return word;
  const letters = [...word].map((letter, i) => (level === "mid" && i === 0 ? letter : "_"));
  return letters.join(" ");
};

const MAX_HINTS_FOR_TWO_STARS = 2;

export const wordSearchStars = (hints: number): 1 | 2 | 3 => {
  if (hints === 0) return 3;
  return hints <= MAX_HINTS_FOR_TWO_STARS ? 2 : 1;
};

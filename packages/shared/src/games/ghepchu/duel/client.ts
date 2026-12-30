import { applyHint, initBoard, type GhepChuBoard, type GhepChuLetter } from "../board";

export { actionId, clockOffset, newerView, secondsLeft } from "../../duel/client";

type Puzzle = { slots: readonly (string | null)[]; tiles: readonly string[] };

const sameList = (a: readonly (string | null)[], b: readonly (string | null)[]): boolean => a.length === b.length && a.every((value, i) => value === b[i]);

/** The board for the puzzle on screen: keeps what was typed for the same word and locks the opened hints. */
export const boardFor = (puzzle: Puzzle, openedHints: readonly GhepChuLetter[], previous?: GhepChuBoard): GhepChuBoard => {
  const kept = previous && sameList(previous.slots, puzzle.slots) && sameList(previous.tiles, puzzle.tiles) ? previous : initBoard(puzzle);
  // The answer is unknown here, so a hint may take its letter from any blank the player can still change.
  return openedHints.reduce((board, hint) => (board.locked[hint.position] ? board : applyHint(board, hint, "")), kept);
};

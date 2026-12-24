import { applyHint, initBoard, type GhepChuBoard, type GhepChuLetter } from "../board";

/** What web and mobile both need to play a duel, with no UI and no socket. */

/** States can arrive out of order around a reconnect: keep the newest one of a room. */
export const newerView = <T extends { roomId: string; version: number }>(current: T | null, incoming: T): T =>
  current && current.roomId === incoming.roomId && current.version >= incoming.version ? current : incoming;

/** Add this to the device clock to get the server's. */
export const clockOffset = (serverNow: string, receivedAt: number): number => Date.parse(serverNow) - receivedAt;

export const secondsLeft = (deadlineAt: string, offset: number, now: number): number =>
  Math.max(0, Math.ceil((Date.parse(deadlineAt) - (now + offset)) / 1000));

type Puzzle = { slots: readonly (string | null)[]; tiles: readonly string[] };

const sameList = (a: readonly (string | null)[], b: readonly (string | null)[]): boolean => a.length === b.length && a.every((value, i) => value === b[i]);

/** The board for the puzzle on screen: keeps what was typed for the same word and locks the opened hints. */
export const boardFor = (puzzle: Puzzle, openedHints: readonly GhepChuLetter[], previous?: GhepChuBoard): GhepChuBoard => {
  const kept = previous && sameList(previous.slots, puzzle.slots) && sameList(previous.tiles, puzzle.tiles) ? previous : initBoard(puzzle);
  // The answer is unknown here, so a hint may take its letter from any blank the player can still change.
  return openedHints.reduce((board, hint) => (board.locked[hint.position] ? board : applyHint(board, hint, "")), kept);
};

/** A v4 uuid. It only has to tell one action from another, so Math.random is enough (React Native has no randomUUID). */
export const actionId = (): string =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });

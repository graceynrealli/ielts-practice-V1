/** One word of Ghép chữ: which tray tile sits in which blank. Shared by web and mobile. */
export type GhepChuBoard = {
  /** Shown letter or null (blank) for each position of the word. */
  slots: readonly (string | null)[];
  tiles: readonly string[];
  /** Tile index in each position; null for shown and still empty positions. */
  placed: (number | null)[];
  /** Positions opened by a hint: they cannot be taken back. */
  locked: boolean[];
};

export type GhepChuLetter = { position: number; letter: string };

export const initBoard = (puzzle: { slots: readonly (string | null)[]; tiles: readonly string[] }): GhepChuBoard => ({
  slots: puzzle.slots,
  tiles: puzzle.tiles,
  placed: puzzle.slots.map(() => null),
  locked: puzzle.slots.map(() => false),
});

/** The letter on a position, or "" when it is empty. */
export const letterAt = (board: GhepChuBoard, position: number): string => {
  const tile = board.placed[position];
  return board.slots[position] ?? (tile === null || tile === undefined ? "" : (board.tiles[tile] ?? ""));
};

/** Every blank in order: its letter or null. */
export const filledSlots = (board: GhepChuBoard): (string | null)[] =>
  board.slots.flatMap((shown, position) => (shown === null ? [letterAt(board, position) || null] : []));

/** The letters placed so far, in blank order: what the API checks. */
export const filled = (board: GhepChuBoard): string[] => filledSlots(board).filter((letter): letter is string => letter !== null);

export const isFull = (board: GhepChuBoard): boolean => filledSlots(board).every((letter) => letter !== null);

const setTile = (board: GhepChuBoard, position: number, tile: number | null): (number | null)[] =>
  board.placed.map((value, i) => (i === position ? tile : value));

/** Puts a tray tile into the first empty blank. Does nothing when the tile is used or no blank is free. */
export const place = (board: GhepChuBoard, tile: number): GhepChuBoard => {
  if (board.placed.includes(tile)) return board;
  const position = board.slots.findIndex((shown, i) => shown === null && board.placed[i] === null);
  return position < 0 ? board : { ...board, placed: setTile(board, position, tile) };
};

export const unplace = (board: GhepChuBoard, position: number): GhepChuBoard =>
  board.slots[position] !== null || board.locked[position] ? board : { ...board, placed: setTile(board, position, null) };

/** After a wrong try: right letters stay, wrong ones go back to the tray. */
export const keepCorrect = (board: GhepChuBoard, word: string): GhepChuBoard => ({
  ...board,
  placed: board.placed.map((tile, position) => (letterAt(board, position) === word.charAt(position) ? tile : null)),
});

/** Puts the hinted letter in place and locks it, taking its tile from a wrong blank when the tray has none left. */
export const applyHint = (board: GhepChuBoard, { position, letter }: GhepChuLetter, word: string): GhepChuBoard => {
  const free = board.tiles.findIndex((tile, t) => tile === letter && !board.placed.includes(t));
  const wrong = board.placed.findIndex((tile, i) => tile !== null && !board.locked[i] && board.tiles[tile] === letter && word.charAt(i) !== letter);
  const own = letterAt(board, position) === letter ? board.placed[position] : null;
  const tile = own ?? (free >= 0 ? free : wrong >= 0 ? board.placed[wrong] : null);
  if (tile === null || tile === undefined) return board;
  return {
    ...board,
    placed: board.placed.map((value, i) => (i === position ? tile : value === tile ? null : value)),
    locked: board.locked.map((value, i) => value || i === position),
  };
};

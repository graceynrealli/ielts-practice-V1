import { shuffle, type Rng } from "../core";
import { BAN_CHU, BAN_CHU_COLORS, BAN_CHU_ROCK } from "./config";
import { cellCenter, colsInRow } from "./geometry";
import type { BanChuBubble, BanChuWord, Cell, Point } from "./types";

const { distance, rows, color } = BAN_CHU;

/** `deck` holds the words of the batch not dealt yet; `shift` flips which rows are the short ones. */
export type Board = { bubbles: BanChuBubble[]; shift: number; nextId: number; deck: BanChuWord[] };

export const emptyBoard = (): Board => ({ bubbles: [], shift: 0, nextId: 1, deck: [] });

export const rowCount = (bubbles: readonly BanChuBubble[]): number => bubbles.reduce((most, b) => Math.max(most, b.row + 1), 0);

const gap = (a: Cell, b: Cell, shift: number): number => {
  const p = cellCenter(a, shift);
  const q = cellCenter(b, shift);
  return Math.hypot(p.x - q.x, p.y - q.y);
};

const drawWord = (deck: BanChuWord[], words: readonly BanChuWord[], used: ReadonlySet<string>, rng: Rng): BanChuWord | null => {
  let refilled = false;
  for (;;) {
    if (!deck.length) {
      if (refilled) return null;
      deck.push(...shuffle(words, rng));
      refilled = true;
    }
    const next = deck.pop();
    if (next && !used.has(next.word)) return next;
  }
};

/** Same colour as the left neighbour 28% of the time, else as the one below 20% of the time (AC9). */
const pickColor = (left: BanChuBubble | undefined, below: BanChuBubble | undefined, rng: Rng): number => {
  const roll = rng();
  if (left && roll < color.sameAsLeft) return left.color;
  if (below && roll < color.sameAsLeft + color.sameAsBelow) return below.color;
  return Math.floor(rng() * BAN_CHU_COLORS.length);
};

/** Moves everything down one row and deals a new row against the ceiling. */
export const pushRow = (board: Board, words: readonly BanChuWord[], rng: Rng): Board => {
  const shift = (board.shift + 1) % 2;
  const deck = [...board.deck];
  const bubbles = board.bubbles.map((b) => ({ ...b, row: b.row + 1 }));
  const used = new Set(bubbles.flatMap((b) => (b.word ? [b.word.word] : [])));
  let nextId = board.nextId;
  let left: BanChuBubble | undefined;
  for (let col = 0; col < colsInRow(0, shift); col += 1) {
    const word = drawWord(deck, words, used, rng);
    if (!word) {
      left = undefined;
      continue;
    }
    used.add(word.word);
    const x = cellCenter({ row: 0, col }, shift).x;
    const below = bubbles.find((b) => b.row === 1 && b.word && Math.abs(cellCenter(b, shift).x - x) < color.belowMaxDx);
    left = { id: nextId, row: 0, col, word, color: pickColor(left, below, rng) };
    nextId += 1;
    bubbles.push(left);
  }
  return { bubbles, shift, nextId, deck };
};

export const pushRows = (board: Board, words: readonly BanChuWord[], count: number, rng: Rng): Board => {
  let next = board;
  for (let i = 0; i < count; i += 1) next = pushRow(next, words, rng);
  return next;
};

export const fillToMinRows = (board: Board, words: readonly BanChuWord[], rng: Rng): Board => {
  let next = board;
  while (rowCount(next.bubbles) < rows.min) next = pushRow(next, words, rng);
  return next;
};

/** Everything connected to `starts` by touching bubbles that pass `joins`. */
const flood = (bubbles: readonly BanChuBubble[], shift: number, starts: readonly BanChuBubble[], joins: (b: BanChuBubble) => boolean): BanChuBubble[] => {
  const seen = new Set(starts.map((b) => b.id));
  const stack = [...starts];
  for (let current = stack.pop(); current; current = stack.pop()) {
    for (const b of bubbles) {
      if (seen.has(b.id) || gap(current, b, shift) >= distance.cluster || !joins(b)) continue;
      seen.add(b.id);
      stack.push(b);
    }
  }
  return bubbles.filter((b) => seen.has(b.id));
};

export const cluster = (bubbles: readonly BanChuBubble[], shift: number, start: BanChuBubble): BanChuBubble[] =>
  flood(bubbles, shift, [start], (b) => b.word !== null && b.color === start.color);

export const blastArea = (bubbles: readonly BanChuBubble[], shift: number, center: Cell): BanChuBubble[] =>
  bubbles.filter((b) => gap(b, center, shift) < distance.bomb);

export const splitFloating = (bubbles: readonly BanChuBubble[], shift: number): { held: BanChuBubble[]; fallen: BanChuBubble[] } => {
  const held = flood(bubbles, shift, bubbles.filter((b) => b.row === 0), () => true);
  const ids = new Set(held.map((b) => b.id));
  return { held, fallen: bubbles.filter((b) => !ids.has(b.id)) };
};

/** Where a missed shot sticks: next to the bubble it touched, or in the first row. */
export const freeCell = (bubbles: readonly BanChuBubble[], shift: number, hit: Cell | null, end: Point): Cell | null => {
  let best: Cell | null = null;
  let bestGap = Infinity;
  for (let row = 0; row <= rows.max; row += 1) {
    for (let col = 0; col < colsInRow(row, shift); col += 1) {
      const cell = { row, col };
      if (bubbles.some((b) => b.row === row && b.col === col)) continue;
      if (hit ? gap(cell, hit, shift) >= distance.cluster : row !== 0) continue;
      const center = cellCenter(cell, shift);
      const away = Math.hypot(center.x - end.x, center.y - end.y);
      if (away < bestGap) {
        best = cell;
        bestGap = away;
      }
    }
  }
  return best;
};

export const rockAt = (id: number, cell: Cell): BanChuBubble => ({ id, row: cell.row, col: cell.col, word: null, color: BAN_CHU_ROCK.color });

export const crumbleRocks = (board: Board): Board => ({
  ...board,
  bubbles: splitFloating(board.bubbles.filter((b) => b.word !== null), board.shift).held,
});

import type { Rng } from "../core";
import { blastArea, cluster, crumbleRocks, fillToMinRows, freeCell, pushRows, rockAt, rowCount, splitFloating, type Board } from "./board";
import { BAN_CHU } from "./config";
import { cellCenter, reachableWords } from "./geometry";
import type { BanChuBubble, BanChuWord, Point } from "./types";

const { score: points, rows } = BAN_CHU;

export type TurnState = { board: Board; score: number; combo: number; bestCombo: number; leftMs: number; bomb: boolean; lives: number };

/** A bubble with where it was: the board may have shifted by the time the screen animates it. */
export type PlacedBubble = BanChuBubble & { center: Point };

export type BanChuEvent =
  | { type: "hit"; word: BanChuWord }
  | { type: "miss"; word: BanChuWord; answerBubbleId: number | null }
  | { type: "popped"; bubbles: PlacedBubble[] }
  | { type: "dropped"; bubbles: PlacedBubble[] }
  | { type: "points"; gain: number; at: Point }
  | { type: "bombReady" }
  | { type: "boardCleared"; bonus: number }
  | { type: "rowPushed" }
  | { type: "deadline" }
  | { type: "rocksCrumbled" };

export type TurnShot = { hitId: number | null; end: Point; ammo: BanChuWord };
export type TurnResult = { turn: TurnState; events: BanChuEvent[]; ok: boolean };

const place = (bubbles: readonly BanChuBubble[], shift: number): PlacedBubble[] => bubbles.map((b) => ({ ...b, center: cellCenter(b, shift) }));

const without = (bubbles: readonly BanChuBubble[], gone: readonly BanChuBubble[]): BanChuBubble[] => {
  const ids = new Set(gone.map((b) => b.id));
  return bubbles.filter((b) => !ids.has(b.id));
};

const applyHit = (turn: TurnState, target: BanChuBubble, ammo: BanChuWord): TurnResult => {
  const { bubbles, shift } = turn.board;
  const popped = turn.bomb ? blastArea(bubbles, shift, target) : cluster(bubbles, shift, target);
  const { held, fallen } = splitFloating(without(bubbles, popped), shift);
  const combo = turn.combo + 1;
  const multiplier = Math.min(points.maxMultiplier, 1 + Math.floor(combo / points.hitsPerStep));
  let gain = (points.pop * popped.length + points.drop * fallen.length) * multiplier;
  const events: BanChuEvent[] = [{ type: "hit", word: ammo }, { type: "popped", bubbles: place(popped, shift) }];
  if (fallen.length) events.push({ type: "dropped", bubbles: place(fallen, shift) });
  events.push({ type: "points", gain, at: cellCenter(target, shift) });

  const bomb = combo % points.bombEvery === 0;
  if (bomb) events.push({ type: "bombReady" });
  if (!held.length) {
    gain += points.clearBonus;
    events.push({ type: "boardCleared", bonus: points.clearBonus });
  }
  return {
    turn: { ...turn, board: { ...turn.board, bubbles: held }, score: turn.score + gain, combo, bestCombo: Math.max(turn.bestCombo, combo), bomb },
    events,
    ok: true,
  };
};

const applyMiss = (turn: TurnState, target: BanChuBubble | null, { end, ammo }: TurnShot): TurnResult => {
  const { board } = turn;
  const answer = board.bubbles.find((b) => b.word?.id === ammo.id);
  const cell = freeCell(board.bubbles, board.shift, target, end);
  const next = cell ? { ...board, bubbles: [...board.bubbles, rockAt(board.nextId, cell)], nextId: board.nextId + 1 } : board;
  return {
    turn: { ...turn, board: next, combo: 0 },
    events: [{ type: "miss", word: ammo, answerBubbleId: answer?.id ?? null }],
    ok: false,
  };
};

/** After the board changed: refill, cut at the line, and never leave the player without a target. */
export const settle = (turn: TurnState, words: readonly BanChuWord[], rng: Rng, events: BanChuEvent[]): TurnState => {
  let { board, lives } = turn;
  if (!board.bubbles.length) board = pushRows(board, words, rows.min, rng);
  board = fillToMinRows(board, words, rng);
  if (rowCount(board.bubbles) > rows.max) {
    // Cutting can leave fewer than the minimum, or a bubble with nothing to hang from.
    const above = board.bubbles.filter((b) => b.row < rows.keptAfterDeadline);
    board = { ...board, bubbles: splitFloating(above, board.shift).held };
    lives = Math.max(0, lives - 1);
    events.push({ type: "deadline" });
    board = fillToMinRows(board, words, rng);
  }
  if (!reachableWords(board.bubbles, board.shift).length) {
    board = fillToMinRows(crumbleRocks(board), words, rng);
    events.push({ type: "rocksCrumbled" });
  }
  return { ...turn, board, lives };
};

/** Everything one landed shot does to the board, in the order of AC21 (ammunition is chosen by the engine). */
export const resolveTurn = (turn: TurnState, shot: TurnShot, words: readonly BanChuWord[], rng: Rng): TurnResult => {
  const target = turn.board.bubbles.find((b) => b.id === shot.hitId) ?? null;
  const applied = target?.word?.id === shot.ammo.id ? applyHit(turn, target, shot.ammo) : applyMiss(turn, target, shot);
  const events = applied.events;
  const next = applied.turn;
  return { turn: settle(next, words, rng, events), events, ok: applied.ok };
};

import type { Rng } from "../core";
import { emptyBoard, pushRow, pushRows, rowCount, type Board } from "./board";
import { BAN_CHU } from "./config";
import { clampAim, reachableWords, traceShot, type Shot } from "./geometry";
import { resolveTurn, settle, type BanChuEvent, type TurnState } from "./turn";
import type { BanChuWord } from "./types";

export type { BanChuEvent, PlacedBubble } from "./turn";

export type BanChuState = TurnState & {
  phase: "playing" | "paused" | "over";
  durationSec: number;
  words: readonly BanChuWord[];
  /** The meaning on the launcher and the one after it; `next` is null when only one word can be hit. */
  ammo: BanChuWord;
  next: BanChuWord | null;
  /** The shot in the air: the screen animates `path`, then calls `landShot`. */
  flight: (Shot & { offsetY: number }) | null;
  /** Time until the ceiling comes down another row. */
  nextRowMs: number;
  shots: number;
  hits: number;
  missed: BanChuWord[];
  correctWordIds: string[];
  seenWordIds: string[];
};

const pick = (words: readonly BanChuWord[], rng: Rng): BanChuWord | undefined => words[Math.floor(rng() * words.length)];

/** Both ammunition words can be hit, and the one just fired is avoided while there is another (AC12, AC17). */
const loadAmmo = (board: Board, offsetY: number, fired: string | null, preferred: BanChuWord | null, rng: Rng): { ammo: BanChuWord; next: BanChuWord | null } => {
  const now = reachableWords(board.bubbles, board.shift, offsetY);
  const open = now.length ? now : reachableWords(board.bubbles, board.shift);
  const fresh = open.filter((w) => w.id !== fired);
  const kept = preferred && fresh.some((w) => w.id === preferred.id) ? preferred : null;
  const ammo = kept ?? pick(fresh.length ? fresh : open, rng);
  if (!ammo) throw new Error("Bắn chữ: no word on the board can be hit");
  const rest = open.filter((w) => w.id !== ammo.id);
  const restFresh = rest.filter((w) => w.id !== fired);
  return { ammo, next: pick(restFresh.length ? restFresh : rest, rng) ?? null };
};

const remember = (seen: readonly string[], ...words: (BanChuWord | null)[]): string[] => {
  const merged = new Set(seen);
  words.forEach((w) => w && merged.add(w.id));
  return [...merged];
};

/** Out of hearts ends the ván at once. */
const endIfLost = (state: BanChuState): BanChuState => (state.lives ? state : { ...state, phase: "over", flight: null });

/** The board is at its last row: the next one dealt costs a heart. */
export const banChuInDanger = ({ phase, board }: Pick<BanChuState, "phase" | "board">): boolean => phase === "playing" && rowCount(board.bubbles) >= BAN_CHU.rows.max;

/** Won by lasting until the time is up with a heart left. */
export const banChuOutcome = (state: BanChuState): "won" | "lost" | null => (state.phase !== "over" ? null : state.lives ? "won" : "lost");

export const createBanChuGame = (words: readonly BanChuWord[], durationSec: number, rng: Rng): BanChuState => {
  const board = pushRows(emptyBoard(), words, BAN_CHU.rows.start, rng);
  const loaded = loadAmmo(board, -BAN_CHU.bubble.rowStep, null, null, rng);
  return {
    phase: "playing", durationSec, leftMs: durationSec * 1000, words, board, ...loaded, flight: null, nextRowMs: BAN_CHU.rows.descendEveryMs,
    score: 0, combo: 0, bestCombo: 0, bomb: false, lives: BAN_CHU.lives, shots: 0, hits: 0,
    missed: [], correctWordIds: [], seenWordIds: remember([], loaded.ammo, loaded.next),
  };
};

/** The board creeps down from one row up until the next row is due, so dealing that row moves nothing. */
export const boardOffset = ({ nextRowMs }: Pick<BanChuState, "nextRowMs">): number => {
  const left = Math.max(0, nextRowMs) / BAN_CHU.rows.descendEveryMs;
  return left ? -BAN_CHU.bubble.rowStep * left : 0;
};

export const startShot = (state: BanChuState, angleDeg: number): BanChuState =>
  state.phase !== "playing" || state.flight
    ? state
    : { ...state, flight: { ...traceShot(state.board.bubbles, state.board.shift, clampAim(angleDeg), boardOffset(state)), offsetY: boardOffset(state) } };

export const landShot = (state: BanChuState, rng: Rng): { state: BanChuState; events: BanChuEvent[] } => {
  const { flight, ammo, phase } = state;
  if (phase !== "playing" || !flight) return { state, events: [] };
  const { turn, events, ok } = resolveTurn(state, { hitId: flight.hitId, end: { x: flight.end.x, y: flight.end.y - flight.offsetY }, ammo }, state.words, rng);
  const loaded = loadAmmo(turn.board, boardOffset(state), ammo.id, state.next, rng);
  return {
    events,
    state: endIfLost({
      ...state,
      ...turn,
      ...loaded,
      flight: null,
      shots: state.shots + 1,
      hits: state.hits + (ok ? 1 : 0),
      missed: ok ? state.missed : [...state.missed.filter((w) => w.id !== ammo.id), ammo],
      correctWordIds: ok ? remember(state.correctWordIds, ammo) : state.correctWordIds,
      seenWordIds: remember(state.seenWordIds, loaded.ammo, loaded.next),
    }),
  };
};

export const swapAmmo = (state: BanChuState): BanChuState =>
  state.phase !== "playing" || state.flight || !state.next ? state : { ...state, ammo: state.next, next: state.ammo };

export const tick = (state: BanChuState, ms: number): BanChuState => {
  if (state.phase !== "playing") return state;
  const leftMs = Math.max(0, state.leftMs - ms);
  const nextRowMs = state.nextRowMs - ms;
  return leftMs ? { ...state, leftMs, nextRowMs } : { ...state, leftMs, nextRowMs, phase: "over", flight: null };
};

/** The ceiling comes down when its time is up, once no shot is in the air. */
export const descend = (state: BanChuState, rng: Rng): { state: BanChuState; events: BanChuEvent[] } => {
  if (state.phase !== "playing" || state.flight || state.nextRowMs > 0) return { state, events: [] };
  const events: BanChuEvent[] = [{ type: "rowPushed" }];
  const turn = settle({ ...state, board: pushRow(state.board, state.words, rng) }, state.words, rng, events);
  // Keep what the player is aiming with while it can still be hit.
  const offsetY = -BAN_CHU.bubble.rowStep;
  const open = new Set(reachableWords(turn.board.bubbles, turn.board.shift, offsetY).map((w) => w.id));
  const keeps = open.has(state.ammo.id) && (!state.next || open.has(state.next.id));
  const loaded = keeps ? { ammo: state.ammo, next: state.next } : loadAmmo(turn.board, offsetY, null, state.ammo, rng);
  return {
    events,
    state: endIfLost({ ...state, ...turn, ...loaded, nextRowMs: BAN_CHU.rows.descendEveryMs, seenWordIds: remember(state.seenWordIds, loaded.ammo, loaded.next) }),
  };
};

export const pauseGame = (state: BanChuState): BanChuState => (state.phase === "playing" ? { ...state, phase: "paused" } : state);

export const resumeGame = (state: BanChuState): BanChuState => (state.phase === "paused" ? { ...state, phase: "playing" } : state);

export const banChuSummary = (state: BanChuState) => ({
  score: state.score,
  hits: state.hits,
  shots: state.shots,
  bestCombo: state.bestCombo,
  missed: state.missed.slice(-BAN_CHU.missedShown),
  correctWordIds: state.correctWordIds,
  seenWordIds: state.seenWordIds,
});

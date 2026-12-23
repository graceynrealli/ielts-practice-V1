import { isMemoryMatch, type MemoryCard } from "./deck";
import { MEMORY_RULES, memoryStage } from "./rules";

export type MemoryPhase = "peek" | "play" | "miss" | "cleared" | "over";

export type MemoryGameState = {
  boards: MemoryCard[][];
  board: number;
  phase: MemoryPhase;
  /** Time left in peek, miss or cleared. */
  phaseMs: number;
  /** Time left in the ván; it only runs in play and miss. */
  timeMs: number;
  /** Face-up cards that are not matched. */
  open: string[];
  /** Word ids matched, over all boards, oldest first. */
  matched: string[];
  /** Word ids that were part of a wrong pair. */
  missed: string[];
  moves: number;
  score: number;
  streak: number;
  bestStreak: number;
};

export type MemoryAction = { type: "tick"; ms: number } | { type: "flip"; cardId: string };
export type MemoryEvent = "flip" | "match" | "miss" | "clear" | "over";
export type MemoryReviewItem = { wordId: string; word: string; meaning: string; missed: boolean };

export const initialMemoryGame = (boards: MemoryCard[][]): MemoryGameState => ({
  boards, board: 0, phase: boards.length ? "peek" : "over", phaseMs: memoryStage(0).peekMs, timeMs: MEMORY_RULES.durationMs,
  open: [], matched: [], missed: [], moves: 0, score: 0, streak: 0, bestStreak: 0,
});

const tick = (s: MemoryGameState, ms: number): MemoryGameState => {
  if (s.phase === "over") return s;
  const phaseMs = Math.max(0, s.phaseMs - ms);
  if (s.phase === "peek") return phaseMs > 0 ? { ...s, phaseMs } : { ...s, phase: "play", phaseMs: 0 };
  if (s.phase === "cleared") {
    if (phaseMs > 0) return { ...s, phaseMs };
    const board = s.board + 1;
    return { ...s, board, phase: "peek", phaseMs: memoryStage(board).peekMs, open: [] };
  }
  const timeMs = Math.max(0, s.timeMs - ms);
  if (timeMs === 0) return { ...s, timeMs, phase: "over", phaseMs: 0 };
  if (s.phase === "miss") return phaseMs > 0 ? { ...s, timeMs, phaseMs } : { ...s, timeMs, phase: "play", phaseMs: 0, open: [] };
  return { ...s, timeMs };
};

const flip = (state: MemoryGameState, cardId: string): MemoryGameState => {
  if (state.phase !== "play" && state.phase !== "miss") return state;
  const cards = state.boards[state.board] ?? [];
  const card = cards.find((c) => c.cardId === cardId);
  if (!card || state.matched.includes(card.wordId)) return state;
  let s = state;
  if (s.phase === "miss") {
    const wasOpen = s.open.includes(cardId);
    s = { ...s, phase: "play", phaseMs: 0, open: [] };
    // Tapping one of the wrong cards only turns the pair back.
    if (wasOpen) return s;
  }
  if (s.open.includes(cardId)) return s;
  const first = cards.find((c) => c.cardId === s.open[0]);
  if (!first) return { ...s, open: [cardId] };
  const moves = s.moves + 1;
  if (!isMemoryMatch(first, card)) {
    return { ...s, moves, streak: 0, phase: "miss", phaseMs: MEMORY_RULES.missMs, open: [first.cardId, cardId], missed: [...new Set([...s.missed, first.wordId, card.wordId])] };
  }
  const streak = s.streak + 1;
  const matched = [...s.matched, card.wordId];
  const boardDone = cards.every((c) => matched.includes(c.wordId));
  const gain = MEMORY_RULES.pairPoints + Math.min(streak - 1, MEMORY_RULES.streakCap) * MEMORY_RULES.streakStep;
  const next = { ...s, moves, matched, streak, bestStreak: Math.max(s.bestStreak, streak), open: [], score: s.score + gain + (boardDone ? MEMORY_RULES.boardBonus : 0) };
  if (!boardDone) return next;
  return s.board + 1 < s.boards.length ? { ...next, phase: "cleared", phaseMs: MEMORY_RULES.clearMs } : { ...next, phase: "over" };
};

export const memoryReducer = (state: MemoryGameState, action: MemoryAction): MemoryGameState =>
  action.type === "tick" ? tick(state, action.ms) : flip(state, action.cardId);

/** What the last action did, so each platform can play its sound or vibration. */
export const memoryEvent = (prev: MemoryGameState, next: MemoryGameState): MemoryEvent | null => {
  if (next.phase === "over") return prev.phase === "over" ? null : "over";
  if (next.phase === "cleared") return prev.phase === "cleared" ? null : "clear";
  if (next.matched.length > prev.matched.length) return "match";
  if (next.moves > prev.moves) return "miss";
  return next.open.some((id) => !prev.open.includes(id)) ? "flip" : null;
};

/** Words met in this ván: matched first, then the ones only missed. */
export const memoryReview = (s: MemoryGameState): MemoryReviewItem[] => {
  const cards = s.boards.flat();
  return [...new Set([...s.matched, ...s.missed])].map((wordId) => ({
    wordId,
    word: cards.find((c) => c.wordId === wordId && c.side === "word")?.text ?? "",
    meaning: cards.find((c) => c.wordId === wordId && c.side === "meaning")?.text ?? "",
    missed: s.missed.includes(wordId),
  }));
};

import type { MemoryCard } from "@ielts/shared";
import { isMemoryMatch } from "@ielts/shared";

export type MemoryState = {
  cards: MemoryCard[];
  /** Face-up cards that are not matched yet (0, 1 or 2). */
  open: string[];
  /** Word ids already matched. */
  matched: string[];
  moves: number;
  /** True while two different cards are shown; the next `hide` clears it. */
  locked: boolean;
};

export type MemoryAction = { type: "flip"; cardId: string } | { type: "hide" };

export const initialMemory = (cards: MemoryCard[]): MemoryState => ({ cards, open: [], matched: [], moves: 0, locked: false });

export const memoryReducer = (state: MemoryState, action: MemoryAction): MemoryState => {
  if (action.type === "hide") return { ...state, open: [], locked: false };
  const card = state.cards.find((c) => c.cardId === action.cardId);
  if (!card || state.locked || state.open.includes(card.cardId) || state.matched.includes(card.wordId)) return state;
  const first = state.cards.find((c) => c.cardId === state.open[0]);
  if (!first) return { ...state, open: [card.cardId] };
  const moves = state.moves + 1;
  if (isMemoryMatch(first, card)) return { ...state, open: [], matched: [...state.matched, card.wordId], moves };
  return { ...state, open: [first.cardId, card.cardId], moves, locked: true };
};

export const isMemoryDone = (state: MemoryState): boolean => state.matched.length === state.cards.length / 2;

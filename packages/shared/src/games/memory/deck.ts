import { shuffle, type GameWord, type Rng } from "../core";

export type MemoryCard = { cardId: string; wordId: string; side: "word" | "meaning"; text: string };

export const buildMemoryDeck = (words: readonly GameWord[], rng: Rng): MemoryCard[] =>
  shuffle(
    words.flatMap((w): MemoryCard[] => [
      { cardId: `${w.id}:word`, wordId: w.id, side: "word", text: w.word },
      { cardId: `${w.id}:meaning`, wordId: w.id, side: "meaning", text: w.meaningVi },
    ]),
    rng,
  );

export const isMemoryMatch = (a: MemoryCard, b: MemoryCard): boolean => a.wordId === b.wordId && a.side !== b.side;

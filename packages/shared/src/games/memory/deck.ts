import { shuffle, type GameWord, type Rng } from "../core";
import { MEMORY_RULES, memoryStage } from "./rules";

export type MemoryCard = { cardId: string; wordId: string; side: "word" | "meaning"; text: string };

export const buildMemoryDeck = (words: readonly GameWord[], rng: Rng): MemoryCard[] =>
  shuffle(
    words.flatMap((w): MemoryCard[] => [
      { cardId: `${w.id}:word`, wordId: w.id, side: "word", text: w.word },
      { cardId: `${w.id}:meaning`, wordId: w.id, side: "meaning", text: w.meaningVi },
    ]),
    rng,
  );

/** Splits the dealt words into boards; words that do not fill a board are dropped. */
export const buildMemoryBoards = (words: readonly GameWord[], rng: Rng): MemoryCard[][] => {
  const boards: MemoryCard[][] = [];
  for (let used = 0; boards.length < MEMORY_RULES.maxBoards; ) {
    const { pairs } = memoryStage(boards.length);
    if (used + pairs > words.length) break;
    boards.push(buildMemoryDeck(words.slice(used, used + pairs), rng));
    used += pairs;
  }
  return boards;
};

export const isMemoryMatch = (a: MemoryCard, b: MemoryCard): boolean => a.wordId === b.wordId && a.side !== b.side;

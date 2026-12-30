import { ConflictException } from "@nestjs/common";
import {
  WORDSEARCH_DUEL_RULES, WORD_SEARCH_LEVELS, buildWordSearch, createRng, dropOverlapping,
  type GameWord, type Placement, type WordSearchCell, type WordSearchDeal, type WordSearchDuelWord,
} from "@ielts/shared";
import { pickSearchWords } from "../../word-search-deal";
import { lowerLevel, type DealInput, type DuelDealer } from "./types";

const GRID_BUILD_ATTEMPTS = 60;
/** The shortest word the pickers take. */
const MIN_LENGTH = 3;

const endOf = ({ word, row, col, dRow, dCol }: Placement): WordSearchCell => [row + dRow * (word.length - 1), col + dCol * (word.length - 1)];

const hidden = ({ id, word, meaningVi }: GameWord, placements: readonly Placement[]): WordSearchDuelWord => {
  const placement = placements.find((p) => p.word === word);
  if (!placement) throw new Error(`Word search grid is missing "${word}"`);
  return { wordId: id, word, meaningVi, start: [placement.row, placement.col], end: endOf(placement) };
};

/**
 * Words that can always be hidden together on either board, the longest first so that a short one does not shut out
 * the longer ones it hides in. It does not depend on the order of the pool.
 */
const surestWords = (pool: readonly GameWord[]): GameWord[] =>
  dropOverlapping(
    pool
      .filter(({ word }) => word.length >= MIN_LENGTH && word.length <= WORD_SEARCH_LEVELS.easy.size)
      .sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word)),
  );

export const wordSearchDealer = {
  canDeal: (pool: readonly GameWord[]): boolean => surestWords(pool).length >= WORDSEARCH_DUEL_RULES.minWords,
  deal: ({ pool, levels, recentIds, seed }: DealInput): WordSearchDeal => {
    const learnerLevel = lowerLevel(levels);
    const level = learnerLevel === "A1" ? "easy" : "mid";
    const { size, count, directions } = WORD_SEARCH_LEVELS[level];
    const picked = pickSearchWords({ pool, recentIds, learnerLevel, count, maxLength: size, rng: createRng(seed) });
    // A random pick can start with a word that shuts the others out; a room that was opened must still get a board.
    const words = picked.length >= WORDSEARCH_DUEL_RULES.minWords ? picked : surestWords(pool).slice(0, count);
    if (words.length < WORDSEARCH_DUEL_RULES.minWords) throw new ConflictException("Not enough words for this game yet");
    const rng = createRng(seed + 1);
    for (let attempt = 0; attempt < GRID_BUILD_ATTEMPTS; attempt += 1) {
      const grid = buildWordSearch(words.map((w) => w.word), size, rng, directions);
      if (grid) return { level, cells: grid.cells, words: words.map((word) => hidden(word, grid.placements)) };
    }
    throw new ConflictException("Could not build the grid, try again");
  },
} satisfies DuelDealer<WordSearchDeal>;

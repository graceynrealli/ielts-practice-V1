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

export const wordSearchDealer = {
  // The level is not known yet, so the words must fit the smaller board.
  canDeal: (pool: readonly GameWord[]): boolean =>
    dropOverlapping(pool.filter(({ word }) => word.length >= MIN_LENGTH && word.length <= WORD_SEARCH_LEVELS.easy.size)).length >= WORDSEARCH_DUEL_RULES.minWords,
  deal: ({ pool, levels, recentIds, seed }: DealInput): WordSearchDeal => {
    const learnerLevel = lowerLevel(levels);
    const level = learnerLevel === "A1" ? "easy" : "mid";
    const { size, count, directions } = WORD_SEARCH_LEVELS[level];
    const words = pickSearchWords({ pool, recentIds, learnerLevel, count, maxLength: size, rng: createRng(seed) });
    if (words.length < WORDSEARCH_DUEL_RULES.minWords) throw new ConflictException("Not enough words for this game yet");
    const rng = createRng(seed + 1);
    for (let attempt = 0; attempt < GRID_BUILD_ATTEMPTS; attempt += 1) {
      const grid = buildWordSearch(words.map((w) => w.word), size, rng, directions);
      if (grid) return { level, cells: grid.cells, words: words.map((word) => hidden(word, grid.placements)) };
    }
    throw new ConflictException("Could not build the grid, try again");
  },
} satisfies DuelDealer<WordSearchDeal>;

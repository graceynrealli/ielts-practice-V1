/**
 * Offline Tìm từ rounds from the words in content/vocab. A stand-in until the word search API exists:
 * the round has the shape of the planned contract, so only `dealRound` changes then.
 */
import {
  buildWordSearch, dropOverlapping, shuffle, vocabSeedFileSchema, WORD_SEARCH_LEVELS,
  type Rng, type VocabSeedWord, type WordSearchLevel,
} from "@ielts/shared";

import a1 from "../../../content/vocab/a1.json";
import a2 from "../../../content/vocab/a2.json";

export type SearchWord = Pick<VocabSeedWord, "word" | "meaningVi" | "exampleEn" | "topic"> & { row: number; col: number };
export type SearchRound = { level: WordSearchLevel; size: number; cells: string[][]; words: SearchWord[] };
export type BoardCell = [number, number];

export const WORDS: readonly VocabSeedWord[] = [a1, a2].flatMap((file) => vocabSeedFileSchema.parse(file).words);

const MIN_WORDS = 3;
const BUILD_ATTEMPTS = 60;

export const topicCounts = (): { key: string; count: number }[] => {
  const counts = new Map<string, number>();
  WORDS.forEach((w) => counts.set(w.topic, (counts.get(w.topic) ?? 0) + 1));
  return [...counts].map(([key, count]) => ({ key, count }));
};

/** Words not seen yet come first, then the least recently seen. Null when the topic cannot fill a ván. */
export const dealRound = (level: WordSearchLevel, topic: string | null, rng: Rng, seen: readonly string[] = []): SearchRound | null => {
  const { size, count, directions } = WORD_SEARCH_LEVELS[level];
  const pool = shuffle(WORDS.filter((w) => w.word.length <= size && (topic === null || w.topic === topic)), rng);
  // Never seen (index -1) first, then the ones seen longest ago; `seen` is oldest first.
  const ordered = [...pool].sort((a, b) => seen.indexOf(a.word) - seen.indexOf(b.word));
  const byWord = new Map(ordered.map((w) => [w.word, w]));
  const chosen = dropOverlapping(ordered.map((w) => ({ id: w.word, word: w.word, meaningVi: w.meaningVi, level: "A1" as const })))
    .slice(0, count)
    .map((w) => w.word);
  if (chosen.length < MIN_WORDS) return null;
  for (let attempt = 0; attempt < BUILD_ATTEMPTS; attempt += 1) {
    const grid = buildWordSearch(chosen, size, rng, directions);
    if (!grid) continue;
    const words = chosen.map((word) => {
      const { meaningVi, exampleEn, topic: key } = byWord.get(word)!;
      const { row, col } = grid.placements.find((p) => p.word === word)!;
      return { word, meaningVi, exampleEn, topic: key, row, col };
    });
    return { level, size, cells: grid.cells, words };
  }
  return null;
};

export const spell = (round: SearchRound, cells: readonly BoardCell[]): string => cells.map(([r, c]) => round.cells[r]?.[c] ?? "").join("");

/** The word not found yet that the selected line spells, read from either end. */
export const findWord = (round: SearchRound, found: readonly string[], cells: readonly BoardCell[]): SearchWord | null => {
  const text = spell(round, cells);
  const reversed = [...text].reverse().join("");
  return round.words.find((w) => !found.includes(w.word) && (w.word === text || w.word === reversed)) ?? null;
};

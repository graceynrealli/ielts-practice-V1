import type { VocabLevel } from "../../vocab";
import { VOCAB_LEVELS } from "../../vocab";
import { shuffle, type Rng } from "./rng";

/** `topic`, `exampleEn` and `pos` are filled by the stores; the offline games and tests may leave them out. */
export type GameWord = { id: string; word: string; meaningVi: string; level: VocabLevel; topic?: string; exampleEn?: string; pos?: string };

/** The letter games lay a word out letter by letter, so they take only these (FEAT-038 R10). */
export const isSpellable = (word: string): boolean => /^[a-z]{3,12}$/.test(word);

export type PickWordsInput = {
  pool: readonly GameWord[];
  /** Word ids the learner saw recently, oldest first (index 0 = longest ago). */
  recentIds: readonly string[];
  learnerLevel: VocabLevel;
  count: number;
  rng: Rng;
  /** Only words with a length in this range (the games lay words out letter by letter). */
  minLength?: number;
  maxLength?: number;
  /** For games that show a word whole (Lật thẻ): phrases, hyphens and apostrophes are fine there. */
  anyCharacters?: boolean;
  /** Share of words taken from the learner's level, the rest from lower levels. Default 0.7. */
  currentLevelShare?: number;
};

const levelIndex = (level: VocabLevel): number => VOCAB_LEVELS.indexOf(level);

/**
 * Picks `count` distinct words: about 70% from the learner's level and the rest from lower levels,
 * skipping recently seen words. When too few fresh words exist it falls back to the least recently seen,
 * and when the level is thin it widens one level up (ADR 0004).
 */
export const pickWords = (input: PickWordsInput): GameWord[] => {
  const { pool, recentIds, learnerLevel, count, rng, minLength = 3, maxLength = 12, currentLevelShare = 0.7, anyCharacters = false } = input;
  const eligible = pool.filter((w) => w.word.length >= minLength && w.word.length <= maxLength && (anyCharacters || isSpellable(w.word)));
  const recentRank = new Map(recentIds.map((id, index) => [id, index] as const));
  const fresh = (w: GameWord): boolean => !recentRank.has(w.id);
  const current = levelIndex(learnerLevel);
  const atLevel = (w: GameWord): boolean => levelIndex(w.level) === current;
  const lower = (w: GameWord): boolean => levelIndex(w.level) < current;

  const chosen: GameWord[] = [];
  const take = (candidates: readonly GameWord[], limit: number): void => {
    for (const w of shuffle(candidates, rng)) {
      if (chosen.length >= count || limit <= 0) return;
      if (chosen.some((c) => c.id === w.id)) continue;
      chosen.push(w);
      limit -= 1;
    }
  };

  const wantCurrent = Math.max(1, Math.round(count * currentLevelShare));
  take(eligible.filter((w) => fresh(w) && atLevel(w)), wantCurrent);
  take(eligible.filter((w) => fresh(w) && lower(w)), count);
  take(eligible.filter((w) => fresh(w) && atLevel(w)), count);
  take(eligible.filter((w) => fresh(w) && levelIndex(w.level) === current + 1), count);
  if (chosen.length < count) {
    const leastRecent = eligible
      .filter((w) => !chosen.some((c) => c.id === w.id))
      .sort((a, b) => (recentRank.get(a.id) ?? -1) - (recentRank.get(b.id) ?? -1));
    for (const w of leastRecent) {
      if (chosen.length >= count) break;
      chosen.push(w);
    }
  }
  return shuffle(chosen, rng);
};

/** Level the learner currently plays at: highest CEFR level among opened lessons, default A1. */
export const learnerLevelFrom = (openedLessonLevels: readonly VocabLevel[]): VocabLevel =>
  openedLessonLevels.reduce<VocabLevel>((best, level) => (levelIndex(level) > levelIndex(best) ? level : best), "A1");

/** Keeps the most recent `limit` ids, newest last. */
export const rememberRecent = (recentIds: readonly string[], newIds: readonly string[], limit = 30): string[] => {
  const merged = [...recentIds.filter((id) => !newIds.includes(id)), ...newIds];
  return merged.slice(-limit);
};

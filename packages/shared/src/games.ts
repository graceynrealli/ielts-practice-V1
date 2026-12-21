import type { VocabLevel } from "./vocab";
import { VOCAB_LEVELS } from "./vocab";

/** Pure game logic shared by API and clients (FEAT-019). The server picks words; clients only render them. */

export type Rng = () => number;

/** Small deterministic generator (mulberry32) so a ván can be rebuilt from its seed. */
export const createRng = (seed: number): Rng => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const shuffle = <T>(items: readonly T[], rng: Rng): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = a;
  }
  return copy;
};

export type GameWord = { id: string; word: string; meaningVi: string; level: VocabLevel };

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
  const { pool, recentIds, learnerLevel, count, rng, minLength = 3, maxLength = 12, currentLevelShare = 0.7 } = input;
  const eligible = pool.filter((w) => w.word.length >= minLength && w.word.length <= maxLength);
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

// ---------- Lật thẻ (memory) ----------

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

// ---------- Ghép chữ ----------

export type GhepChuPuzzle = {
  wordId: string;
  meaningVi: string;
  length: number;
  /** Letter or null (to fill) for each position. */
  slots: (string | null)[];
  /** Letters for the tray, including distractors, shuffled. */
  tiles: string[];
};

const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

/** Reveals about 40% of the letters (at least 1, never all) and adds 2 distractor tiles. */
export const buildGhepChu = (word: GameWord, rng: Rng, distractors = 2): GhepChuPuzzle => {
  const letters = [...word.word];
  const reveal = Math.min(letters.length - 1, Math.max(1, Math.round(letters.length * 0.4)));
  const revealed = new Set(shuffle(letters.map((_, i) => i), rng).slice(0, reveal));
  const slots = letters.map((ch, i) => (revealed.has(i) ? ch : null));
  const missing = letters.filter((_, i) => !revealed.has(i));
  const extras: string[] = [];
  while (extras.length < distractors) {
    const ch = ALPHABET[Math.floor(rng() * ALPHABET.length)] as string;
    if (!letters.includes(ch) && !extras.includes(ch)) extras.push(ch);
  }
  return { wordId: word.id, meaningVi: word.meaningVi, length: letters.length, slots, tiles: shuffle([...missing, ...extras], rng) };
};

/** True when the filled letters (in slot order for the empty slots) complete `word`. */
export const isGhepChuSolved = (puzzle: GhepChuPuzzle, word: string, filled: readonly string[]): boolean => {
  let next = 0;
  const built = puzzle.slots.map((slot) => slot ?? filled[next++] ?? "").join("");
  return next === filled.length && built === word;
};

// ---------- Tìm từ (word search) ----------

export type Placement = { word: string; row: number; col: number; dRow: number; dCol: number };
export type WordSearchGrid = { size: number; cells: string[][]; placements: Placement[] };

const DIRECTIONS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0]];

export const buildWordSearch = (words: readonly string[], size: number, rng: Rng): WordSearchGrid | null => {
  const cells: (string | null)[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => null));
  const placements: Placement[] = [];
  const longestFirst = [...words].sort((a, b) => b.length - a.length);
  for (const word of longestFirst) {
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt += 1) {
      const dir = DIRECTIONS[Math.floor(rng() * DIRECTIONS.length)] as readonly [number, number];
      const [dRow, dCol] = dir;
      const row = Math.floor(rng() * size);
      const col = Math.floor(rng() * size);
      const endRow = row + dRow * (word.length - 1);
      const endCol = col + dCol * (word.length - 1);
      if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
      const fits = [...word].every((ch, i) => {
        const cell = (cells[row + dRow * i] as (string | null)[])[col + dCol * i];
        return cell === null || cell === ch;
      });
      if (!fits) continue;
      [...word].forEach((ch, i) => {
        (cells[row + dRow * i] as (string | null)[])[col + dCol * i] = ch;
      });
      placements.push({ word, row, col, dRow, dCol });
      placed = true;
    }
    if (!placed) return null;
  }
  const filled = cells.map((line) => line.map((cell) => cell ?? (ALPHABET[Math.floor(rng() * ALPHABET.length)] as string)));
  return { size, cells: filled, placements };
};

/** The word spelled by a straight selection from start to end, or null when it is not a straight line. */
export const readSelection = (grid: WordSearchGrid, start: [number, number], end: [number, number]): string | null => {
  const dRow = Math.sign(end[0] - start[0]);
  const dCol = Math.sign(end[1] - start[1]);
  const steps = Math.max(Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1]));
  if (steps > 0 && Math.abs(end[0] - start[0]) !== 0 && Math.abs(end[1] - start[1]) !== 0 && Math.abs(end[0] - start[0]) !== Math.abs(end[1] - start[1])) return null;
  let text = "";
  for (let i = 0; i <= steps; i += 1) {
    const row = grid.cells[start[0] + dRow * i];
    const ch = row?.[start[1] + dCol * i];
    if (ch === undefined) return null;
    text += ch;
  }
  return text;
};

// ---------- XP ----------

export type GameXpConfig = { dailyCap: number; perWord: number; memoryMax: number };
export const DEFAULT_GAME_XP: GameXpConfig = { dailyCap: 20, perWord: 1, memoryMax: 6 };

/** XP for a completed ván before the daily cap. Abandoned ván earn nothing. */
export const gameXpFor = (game: "memory" | "ghepchu" | "wordsearch", input: { completed: boolean; wordsDone: number; moves?: number }, config: GameXpConfig = DEFAULT_GAME_XP): number => {
  if (!input.completed) return 0;
  if (game === "memory") {
    const pairs = input.wordsDone;
    const moves = input.moves ?? pairs * 3;
    const efficiency = Math.max(0, Math.min(1, (pairs * 3 - moves) / (pairs * 2) + 0.5));
    return Math.max(1, Math.round(config.memoryMax * efficiency));
  }
  return input.wordsDone * config.perWord;
};

/** Applies the daily cap: returns the XP actually awarded now. */
export const applyDailyCap = (earned: number, awardedToday: number, config: GameXpConfig = DEFAULT_GAME_XP): number =>
  Math.max(0, Math.min(earned, config.dailyCap - awardedToday));

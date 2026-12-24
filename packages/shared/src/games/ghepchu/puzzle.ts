import { shuffle, type GameWord, type Rng } from "../core";
import { ALPHABET } from "../core/alphabet";
import { GHEPCHU_RULES } from "./config";
import { maxHintsFor } from "./rules";

export type GhepChuPuzzle = {
  wordId: string;
  /** The English word: needed for audio and the example. Reading it early is not guarded against (FEAT-022). */
  word: string;
  pos: string;
  topic: string;
  exampleEn: string;
  /** "Mở 1 chữ" uses this word allows. */
  maxHints: number;
  meaningVi: string;
  length: number;
  /** Letter or null (to fill) for each position. */
  slots: (string | null)[];
  /** Letters for the tray, including distractors, shuffled. */
  tiles: string[];
};

/** Reveals about 20% of the letters (at least 1, never all) and adds 2 distractor tiles. */
export const buildGhepChu = (word: GameWord, rng: Rng, distractors = 2): GhepChuPuzzle => {
  const letters = [...word.word];
  const reveal = Math.min(letters.length - 1, Math.max(1, Math.round(letters.length * GHEPCHU_RULES.revealRatio)));
  const revealed = new Set(shuffle(letters.map((_, i) => i), rng).slice(0, reveal));
  const slots = letters.map((ch, i) => (revealed.has(i) ? ch : null));
  const missing = letters.filter((_, i) => !revealed.has(i));
  const extras: string[] = [];
  while (extras.length < distractors) {
    const ch = ALPHABET[Math.floor(rng() * ALPHABET.length)] as string;
    if (!letters.includes(ch) && !extras.includes(ch)) extras.push(ch);
  }
  return {
    wordId: word.id, word: word.word, pos: word.pos ?? "", topic: word.topic ?? "", exampleEn: word.exampleEn ?? "",
    maxHints: maxHintsFor(missing.length), meaningVi: word.meaningVi, length: letters.length, slots, tiles: shuffle([...missing, ...extras], rng),
  };
};

/** True when the filled letters (in slot order for the empty slots) complete `word`. */
export const isGhepChuSolved = (puzzle: GhepChuPuzzle, word: string, filled: readonly string[]): boolean => {
  let next = 0;
  const built = puzzle.slots.map((slot) => slot ?? filled[next++] ?? "").join("");
  return next === filled.length && built === word;
};

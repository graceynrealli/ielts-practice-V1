import type { GameWord } from "../core";

const reverse = (text: string): string => [...text].reverse().join("");

/** True when one word can be read inside the other, which would give a ván two answers for one word. */
const overlaps = (a: string, b: string): boolean => a.includes(b) || b.includes(a) || a.includes(reverse(b)) || b.includes(reverse(a));

export const dropOverlapping = (words: readonly GameWord[]): GameWord[] =>
  words.reduce<GameWord[]>((kept, word) => (kept.some((other) => overlaps(other.word, word.word)) ? kept : [...kept, word]), []);

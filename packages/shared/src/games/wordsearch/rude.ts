import type { Placement } from "./grid";

/** English strings a board must not spell by chance. Learners read the letters closely. */
const RUDE = [
  "anal", "anus", "arse", "ass", "bitch", "boob", "cock", "cum", "cunt", "damn", "dick", "dildo", "fag", "fuc", "fuk",
  "jizz", "kkk", "nazi", "nig", "penis", "piss", "porn", "pube", "rape", "sex", "shit", "slut", "tit", "twat", "vagina", "wank", "whore",
];

const STEPS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] as const;

const cellsOf = (p: Placement): Set<string> => new Set([...p.word].map((_, i) => `${p.row + p.dRow * i},${p.col + p.dCol * i}`));

/** The cells of the first rude string readable in any direction, unless one hidden word spells it ("class"). */
export const findRude = (cells: readonly (readonly string[])[], placements: readonly Placement[]): [number, number][] | null => {
  const words = placements.map(cellsOf);
  for (let row = 0; row < cells.length; row += 1) {
    for (let col = 0; col < cells.length; col += 1) {
      for (const [dRow, dCol] of STEPS) {
        for (const rude of RUDE) {
          if (![...rude].every((letter, i) => cells[row + dRow * i]?.[col + dCol * i] === letter)) continue;
          const path = [...rude].map((_, i): [number, number] => [row + dRow * i, col + dCol * i]);
          if (!words.some((word) => path.every(([r, c]) => word.has(`${r},${c}`)))) return path;
        }
      }
    }
  }
  return null;
};

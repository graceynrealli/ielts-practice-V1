import { describe, expect, it } from "vitest";
import { createRng } from "../core";
import { buildWordSearch, snapSelection, type WordSearchGrid } from "./grid";
import { WORD_SEARCH_LEVELS, type WordSearchLevel } from "./levels";

const WORDS = ["house", "water", "money", "apple", "bread"];

describe("buildWordSearch with a level", () => {
  it.each(Object.keys(WORD_SEARCH_LEVELS) as WordSearchLevel[])("%s only uses its own directions", (level) => {
    const { size, directions } = WORD_SEARCH_LEVELS[level];
    const allowed = new Set(directions.map(String));
    for (let seed = 1; seed <= 20; seed += 1) {
      const grid = buildWordSearch(WORDS, size, createRng(seed), directions);
      expect(grid).not.toBeNull();
      for (const p of grid!.placements) expect(allowed.has(String([p.dRow, p.dCol]))).toBe(true);
    }
  });
  it("fills the gaps only with letters of the hidden words and common letters", () => {
    const allowed = new Set([..."catdog", ..."aeiounrst"]);
    const grid = buildWordSearch(["cat", "dog"], 8, createRng(3))!;
    expect(grid.cells.flat().filter((ch) => !allowed.has(ch))).toEqual([]);
  });
});

const RUDE = ["ass", "tit", "sex", "cum", "shit", "fuc", "dick", "cock", "cunt", "porn", "anal"];
const ALL_DIRECTIONS = [-1, 0, 1].flatMap((r) => [-1, 0, 1].map((c): [number, number] => [r, c])).filter(([r, c]) => r !== 0 || c !== 0);

/** Rude strings readable in any direction, leaving out those spelled inside one hidden word ("class"). */
const rudeHits = ({ cells, placements }: WordSearchGrid): string[] => {
  const inside = placements.map((p) => new Set([...p.word].map((_, i) => String([p.row + p.dRow * i, p.col + p.dCol * i]))));
  return RUDE.flatMap((rude) =>
    cells.flatMap((line, row) =>
      line.flatMap((_, col) =>
        ALL_DIRECTIONS.flatMap(([dRow, dCol]) => {
          const path = [...rude].map((letter, i) => [row + dRow * i, col + dCol * i, letter] as const);
          const spelled = path.every(([r, c, letter]) => cells[r]?.[c] === letter);
          return spelled && !inside.some((word) => path.every(([r, c]) => word.has(String([r, c])))) ? [rude] : [];
        }),
      ),
    ),
  );
};

describe("rude strings", () => {
  it.each(Object.keys(WORD_SEARCH_LEVELS) as WordSearchLevel[])("%s boards never spell one by chance", (level) => {
    const { size, directions } = WORD_SEARCH_LEVELS[level];
    const bad: string[] = [];
    for (let seed = 1; seed <= 1000; seed += 1) {
      const grid = buildWordSearch(["cat", "sister", "house", "bus", "sofa"], size, createRng(seed), directions);
      expect(grid).not.toBeNull();
      bad.push(...rudeHits(grid!));
    }
    expect(bad).toEqual([]);
  });
  it("still hides a word that contains one, such as class or grass", () => {
    const grid = buildWordSearch(["class", "grass"], 8, createRng(4))!;
    expect(grid.placements.map((p) => p.word).sort()).toEqual(["class", "grass"]);
  });
});

describe("snapSelection", () => {
  it("keeps an exact straight line", () => {
    expect(snapSelection([1, 1], [3, 3], 8)).toEqual([[1, 1], [2, 2], [3, 3]]);
  });
  it("snaps a slanted drag to the nearest direction", () => {
    expect(snapSelection([0, 0], [1, 5], 8)).toEqual([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]]);
  });
  it("stops at the edge of the board", () => {
    expect(snapSelection([0, 6], [2, 9], 8)).toEqual([[0, 6], [1, 7]]);
  });
  it("is one cell when start and end are the same", () => {
    expect(snapSelection([2, 2], [2, 2], 8)).toEqual([[2, 2]]);
  });
});

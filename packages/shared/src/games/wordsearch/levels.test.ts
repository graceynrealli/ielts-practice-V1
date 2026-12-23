import { describe, expect, it } from "vitest";
import { clueFor, WORD_SEARCH_LEVELS, wordSearchLevelSchema, wordSearchStars } from "./levels";

describe("word search levels", () => {
  it("sets the board size and word count per level", () => {
    expect(Object.entries(WORD_SEARCH_LEVELS).map(([key, l]) => [key, l.size, l.count])).toEqual([["easy", 8, 5], ["mid", 9, 6], ["hard", 10, 8]]);
  });
  it("opens more directions on harder levels", () => {
    expect(WORD_SEARCH_LEVELS.easy.directions).toEqual([[0, 1], [1, 0]]);
    expect(WORD_SEARCH_LEVELS.mid.directions).toEqual([[0, 1], [1, 0], [1, 1], [-1, 1]]);
    expect(new Set(WORD_SEARCH_LEVELS.hard.directions.map(String)).size).toBe(8);
  });
  it("rejects an unknown level", () => {
    expect(wordSearchLevelSchema.safeParse("expert").success).toBe(false);
  });
  it("shows less of the word on harder levels", () => {
    expect(clueFor("easy", "knee")).toBe("knee");
    expect(clueFor("mid", "knee")).toBe("k _ _ _");
    expect(clueFor("hard", "knee")).toBe("_ _ _ _");
  });
  it("gives 3, 2 or 1 stars by the number of hints", () => {
    expect([0, 1, 2, 3].map(wordSearchStars)).toEqual([3, 2, 2, 1]);
  });
});

import { WORD_SEARCH_LEVELS, readSelection, type GameWord, type VocabLevel } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import type { DealInput } from "./types";
import { wordSearchDealer } from "./wordsearch";

const words = (list: string[], level: VocabLevel = "A1"): GameWord[] => list.map((word) => ({ id: `id-${word}`, word, meaningVi: `nghĩa ${word}`, level, exampleEn: `a ${word}`, topic: "food", pos: "n" }));
const MANY = ["bread", "apple", "lemon", "grape", "pizza", "candy", "mango", "onion", "sugar", "honey"];
const input = (more: Partial<DealInput> = {}): DealInput => ({
  settings: { topic: null }, pool: words(MANY), levels: ["A1", "A1"], recentIds: [], memoryStyle: () => Promise.reject(new Error("unused")), seed: 7, ...more,
});

describe("dealing Tìm từ", () => {
  it.each([
    [["A1", "B2"], "easy"],
    [["A2", "A2"], "mid"],
    [["B1", "A2"], "mid"],
  ] as const)("plays %o at %s level, that of the one further behind", (levels, level) => {
    const deal = wordSearchDealer.deal(input({ levels }));
    const { size, count } = WORD_SEARCH_LEVELS[level];
    expect(deal.level).toBe(level);
    expect(deal.cells).toHaveLength(size);
    expect(deal.cells.every((row) => row.length === size)).toBe(true);
    expect(deal.words).toHaveLength(count);
  });

  it("puts every word on the board where it says, in the directions of the level", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { level, cells, words: dealt } = wordSearchDealer.deal(input({ seed, levels: seed % 2 ? ["A2", "A2"] : ["A1", "A1"] }));
      for (const { word, wordId, meaningVi, start, end } of dealt) {
        expect(readSelection({ size: cells.length, cells, placements: [] }, start, end)).toBe(word);
        expect([wordId, meaningVi]).toEqual([`id-${word}`, `nghĩa ${word}`]);
        const step = [Math.sign(end[0] - start[0]), Math.sign(end[1] - start[1])];
        expect(WORD_SEARCH_LEVELS[level].directions).toContainEqual(step);
      }
    }
  });

  it("carries no example sentence into the match", () => {
    expect(Object.keys(wordSearchDealer.deal(input()).words[0]!).sort()).toEqual(["end", "meaningVi", "start", "word", "wordId"]);
  });

  it("skips words either player met lately while there are enough others", () => {
    const recentIds = MANY.slice(0, 5).map((word) => `id-${word}`);
    expect(wordSearchDealer.deal(input({ recentIds })).words.map((w) => w.word).sort()).toEqual([...MANY.slice(5)].sort());
  });

  it("deals fewer words on a thin topic, but never fewer than three", () => {
    expect(wordSearchDealer.deal(input({ pool: words(["bread", "apple", "lemon"]) })).words).toHaveLength(3);
    expect(() => wordSearchDealer.deal(input({ pool: words(["bread", "apple"]) }))).toThrow("Not enough words");
  });

  it("deals every topic it opens a room for, however the pick goes", () => {
    // "ear" hides inside all the others: picked first it leaves room for nothing else.
    const pool = words(["bear", "near", "pear", "ear"]);
    expect(wordSearchDealer.canDeal(pool)).toBe(true);
    for (let seed = 0; seed < 100; seed += 1) {
      for (const levels of [["A1", "A1"], ["A2", "A2"]] as const) {
        const dealt = wordSearchDealer.deal(input({ pool, seed, levels })).words.map((w) => w.word);
        expect(dealt.sort()).toEqual(["bear", "near", "pear"]);
      }
    }
    expect(wordSearchDealer.canDeal([...pool].reverse())).toBe(true);
  });

  it("opens a room only when three words can be hidden on either board", () => {
    expect(wordSearchDealer.canDeal(words(["bread", "apple", "lemon"]))).toBe(true);
    expect(wordSearchDealer.canDeal(words(["bread", "apple"]))).toBe(false);
    // One hides inside another, one does not fit the 8x8 board, one is too short.
    expect(wordSearchDealer.canDeal(words(["bear", "ear", "cat"]))).toBe(false);
    expect(wordSearchDealer.canDeal(words(["cat", "dog", "breakfast", "ox"]))).toBe(false);
  });

  it("never hides a phrase, a hyphen or an apostrophe (FEAT-038 R10)", () => {
    const odd = ["a lot", "x-ray", "o'er"];
    expect(wordSearchDealer.canDeal(words(["bread", "apple", ...odd]))).toBe(false);
    // "ear" shuts the others out when picked first, so some seeds take the surest words instead.
    const pool = words(["bear", "near", "pear", "ear", ...odd]);
    for (let seed = 0; seed < 100; seed += 1) {
      expect(wordSearchDealer.deal(input({ pool, seed })).words.map((w) => w.word).sort()).toEqual(["bear", "near", "pear"]);
    }
  });
});

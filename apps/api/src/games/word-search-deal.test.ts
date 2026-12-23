import { createRng, type GameWord } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { pickSearchWords } from "./word-search-deal";

const words = (list: string[]): GameWord[] => list.map((word) => ({ id: word, word, meaningVi: word, level: "A1" }));
const pick = (pool: GameWord[], count: number, recentIds: string[] = [], seed = 1, maxLength = 8) =>
  pickSearchWords({ pool, recentIds, learnerLevel: "A1", count, maxLength, rng: createRng(seed) }).map((w) => w.word);

describe("pickSearchWords", () => {
  it("refills after dropping a word that hides inside another", () => {
    const pool = words(["ear", "bear", "cat", "tac", "dog", "sun"]);
    for (let seed = 0; seed < 30; seed += 1) {
      const chosen = pick(pool, 4, [], seed);
      expect(chosen).toHaveLength(4);
      expect(chosen.filter((w) => w === "ear" || w === "bear")).toHaveLength(1);
      expect(chosen.filter((w) => w === "cat" || w === "tac")).toHaveLength(1);
    }
  });

  it("returns fewer words when nothing else fits", () => {
    expect(pick(words(["cat", "tac", "dog"]), 5).sort()).toHaveLength(2);
  });

  it("prefers words not seen recently", () => {
    const pool = words(["cat", "dog", "sun", "pig", "bus", "map", "egg", "hat", "cup", "bed"]);
    for (let seed = 0; seed < 30; seed += 1) {
      expect(pick(pool, 5, ["cat", "dog", "sun", "pig", "bus"], seed).sort()).toEqual(["bed", "cup", "egg", "hat", "map"]);
    }
  });

  it("leaves out words longer than the board", () => {
    expect(pick(words(["cat", "dog", "elephant"]), 3, [], 1, 7).sort()).toEqual(["cat", "dog"]);
  });
});

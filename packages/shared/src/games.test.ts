import { describe, expect, it } from "vitest";
import {
  applyDailyCap, buildGhepChu, buildMemoryDeck, buildWordSearch, createRng, gameXpFor, isGhepChuSolved, isMemoryMatch,
  learnerLevelFrom, pickWords, readSelection, rememberRecent, type GameWord,
} from "./games";

const pool: GameWord[] = Array.from({ length: 40 }, (_, i) => ({
  id: `w${i}`,
  word: ["house", "water", "money", "apple", "bread", "chair"][i % 6] + String.fromCharCode(97 + (i % 26)),
  meaningVi: `nghĩa ${i}`,
  level: i < 25 ? "A1" : "A2",
}));

describe("pickWords", () => {
  it("returns distinct words and skips recent ones when enough fresh exist", () => {
    const recent = pool.slice(0, 10).map((w) => w.id);
    const picked = pickWords({ pool, recentIds: recent, learnerLevel: "A2", count: 8, rng: createRng(1) });
    expect(new Set(picked.map((w) => w.id)).size).toBe(8);
    expect(picked.every((w) => !recent.includes(w.id))).toBe(true);
  });
  it("mixes about 70% current level and the rest lower", () => {
    const picked = pickWords({ pool, recentIds: [], learnerLevel: "A2", count: 10, rng: createRng(2) });
    expect(picked.filter((w) => w.level === "A2")).toHaveLength(7);
  });
  it("falls back to least recently seen when the pool is exhausted", () => {
    const small = pool.slice(0, 5);
    const picked = pickWords({ pool: small, recentIds: small.map((w) => w.id), learnerLevel: "A1", count: 3, rng: createRng(3) });
    expect(picked.map((w) => w.id).sort()).toEqual(["w0", "w1", "w2"]);
  });
  it("is deterministic for a seed", () => {
    const a = pickWords({ pool, recentIds: [], learnerLevel: "A1", count: 5, rng: createRng(9) });
    const b = pickWords({ pool, recentIds: [], learnerLevel: "A1", count: 5, rng: createRng(9) });
    expect(a).toEqual(b);
  });
});

describe("learner level and recent words", () => {
  it("takes the highest opened level, default A1", () => {
    expect(learnerLevelFrom([])).toBe("A1");
    expect(learnerLevelFrom(["A1", "B1", "A2"])).toBe("B1");
  });
  it("keeps only the newest 30 ids", () => {
    const old = Array.from({ length: 30 }, (_, i) => `o${i}`);
    const next = rememberRecent(old, ["n1", "n2"]);
    expect(next).toHaveLength(30);
    expect(next.slice(-2)).toEqual(["n1", "n2"]);
    expect(next).not.toContain("o0");
  });
});

describe("memory", () => {
  it("builds two cards per word and matches word with meaning only", () => {
    const deck = buildMemoryDeck(pool.slice(0, 4), createRng(4));
    expect(deck).toHaveLength(8);
    const [a, b] = deck.filter((c) => c.wordId === "w0");
    expect(isMemoryMatch(a!, b!)).toBe(true);
    expect(isMemoryMatch(a!, a!)).toBe(false);
  });
});

describe("ghép chữ", () => {
  const word = pool[0] as GameWord;
  it("reveals some letters, hides at least one, adds distractors", () => {
    const puzzle = buildGhepChu(word, createRng(5));
    const hidden = puzzle.slots.filter((s) => s === null).length;
    expect(hidden).toBeGreaterThanOrEqual(1);
    expect(hidden).toBeLessThan(word.word.length);
    expect(puzzle.tiles).toHaveLength(hidden + 2);
  });
  it("shows about 20% of the letters, never fewer than one", () => {
    const shown = ["cat", "house", "computer", "chocolates"].map((text) => buildGhepChu({ ...word, word: text }, createRng(5)).slots.filter((s) => s !== null).length);
    expect(shown).toEqual([1, 1, 2, 2]);
  });
  it("is solved only with the right letters in order", () => {
    const puzzle = buildGhepChu(word, createRng(5));
    const missing = [...word.word].filter((_, i) => puzzle.slots[i] === null);
    expect(isGhepChuSolved(puzzle, word.word, missing)).toBe(true);
    expect(isGhepChuSolved(puzzle, word.word, [...missing].reverse().concat("z").slice(0, missing.length))).toBe(missing.length === 1 && missing[0] === "z");
    expect(isGhepChuSolved(puzzle, word.word, missing.slice(1))).toBe(false);
  });
});

describe("word search", () => {
  it("places every word and can read it back", () => {
    const words = ["house", "water", "money", "apple"];
    const grid = buildWordSearch(words, 7, createRng(6));
    expect(grid).not.toBeNull();
    for (const p of grid!.placements) {
      const end: [number, number] = [p.row + p.dRow * (p.word.length - 1), p.col + p.dCol * (p.word.length - 1)];
      expect(readSelection(grid!, [p.row, p.col], end)).toBe(p.word);
    }
  });
  it("rejects non-straight selections", () => {
    const grid = buildWordSearch(["house"], 7, createRng(7))!;
    expect(readSelection(grid, [0, 0], [1, 3])).toBeNull();
  });
});

describe("xp", () => {
  it("gives nothing for an abandoned ván", () => {
    expect(gameXpFor("ghepchu", { completed: false, wordsDone: 2 })).toBe(0);
  });
  it("pays 1 XP per word for ghép chữ and tìm từ", () => {
    expect(gameXpFor("ghepchu", { completed: true, wordsDone: 3 })).toBe(3);
    expect(gameXpFor("wordsearch", { completed: true, wordsDone: 5 })).toBe(5);
  });
  it("memory pays more for fewer moves, at least 1", () => {
    expect(gameXpFor("memory", { completed: true, wordsDone: 6, moves: 8 })).toBeGreaterThan(gameXpFor("memory", { completed: true, wordsDone: 6, moves: 30 }));
    expect(gameXpFor("memory", { completed: true, wordsDone: 6, moves: 200 })).toBe(1);
  });
  it("caps at 20 XP per day", () => {
    expect(applyDailyCap(5, 18)).toBe(2);
    expect(applyDailyCap(5, 20)).toBe(0);
    expect(applyDailyCap(3, 0)).toBe(3);
  });
});

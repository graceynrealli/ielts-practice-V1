import { describe, expect, it } from "vitest";
import { createRng, type GameWord } from "../core";
import { dealBanChuWords } from "./deal";
import { manyWords } from "./test-fixtures";

const gameWord = (id: string, text: string, meaningVi = `nghĩa ${id}`, level: GameWord["level"] = "A1"): GameWord => ({ id, word: text, meaningVi, level });
const pool = (extra: GameWord[] = []) => [...manyWords.map((w) => gameWord(w.id, w.word)), ...extra];
const deal = (list: GameWord[], recentIds: string[] = [], seed = 1) => dealBanChuWords({ pool: list, recentIds, learnerLevel: "A1", rng: createRng(seed) });

describe("dealBanChuWords", () => {
  it("deals 80 distinct words with only what the board needs", () => {
    const more = Array.from({ length: 30 }, (_, i) => gameWord(`m${i}`, `zz${String.fromCharCode(97 + (i % 26))}${i > 25 ? "x" : ""}`));
    const words = deal(pool(more));
    expect(words).toHaveLength(80);
    expect(new Set(words.map((w) => w.word)).size).toBe(80);
    expect(Object.keys(words[0]!)).toEqual(["id", "word", "meaningVi"]);
  });
  it("keeps words of 3 to 8 letters, at most one level above the learner", () => {
    const words = deal([gameWord("1", "ox"), gameWord("2", "vegetables"), gameWord("3", "cat"), gameWord("4", "dog", "chó", "A2"), gameWord("5", "owl", "cú", "B1")]);
    expect(words.map((w) => w.word).sort()).toEqual(["cat", "dog"]);
  });
  it("never deals two words that are the same or share part of a meaning", () => {
    const words = deal([gameWord("1", "road", "con đường, phố"), gameWord("2", "street", "Phố"), gameWord("3", "bank", "ngân hàng"), gameWord("4", "bank", "bờ sông"), gameWord("5", "sugar", "đường".normalize("NFD"))]);
    const names = words.map((w) => w.word);
    expect(names.filter((n) => n === "road" || n === "street")).toHaveLength(1);
    expect(names.filter((n) => n === "bank")).toHaveLength(1);
    expect(words).toHaveLength(3);
  });
  it("avoids recently seen words while enough others exist", () => {
    const more = Array.from({ length: 10 }, (_, i) => gameWord(`m${i}`, `qq${String.fromCharCode(97 + i)}`));
    const words = deal(pool(more), more.map((w) => w.id));
    expect(words.filter((w) => w.id.startsWith("m"))).toHaveLength(0);
  });
});

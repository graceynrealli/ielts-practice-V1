import { describe, expect, it } from "vitest";
import { createRng } from "./rng";
import { isSpellable, pickWords, type GameWord } from "./words";

const word = (text: string): GameWord => ({ id: text, word: text, meaningVi: text, level: "A1" });
const pool = ["cat", "well-known", "get along with", "o'clock", "environmental"].map(word);
const pick = (anyCharacters: boolean) =>
  pickWords({ pool, recentIds: [], learnerLevel: "A1", count: 5, rng: createRng(1), maxLength: 16, anyCharacters }).map((w) => w.word).sort();

describe("words a letter game may take (FEAT-038 R10)", () => {
  it("leaves out phrases, hyphens, apostrophes and long words", () => {
    expect(pick(false)).toEqual(["cat"]);
    expect(isSpellable("go")).toBe(false);
  });

  it("gives every word to a game that shows it whole", () => {
    expect(pick(true)).toEqual(["cat", "environmental", "get along with", "o'clock", "well-known"]);
  });
});

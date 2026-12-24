import { describe, expect, it } from "vitest";
import { createRng } from "../core";
import { roundCheckSchema, roundStartSchema } from "../classic-api";
import { ghepChuHintSchema } from "./api";
import { buildGhepChu } from "./puzzle";

describe("ghép chữ contract", () => {
  it("accepts only the three round sizes", () => {
    expect(roundStartSchema.safeParse({ game: "ghepchu", size: 15 }).success).toBe(true);
    expect(roundStartSchema.safeParse({ game: "ghepchu", size: 12 }).success).toBe(false);
  });
  it("checks words 0 to 19, with or without an attempt number", () => {
    expect(roundCheckSchema.safeParse({ index: 19, letters: ["a"] }).success).toBe(true);
    expect(roundCheckSchema.safeParse({ index: 20, letters: ["a"] }).success).toBe(false);
    expect(roundCheckSchema.safeParse({ index: 0, letters: [], attempt: 0 }).success).toBe(false);
  });
  it("lets a hint request carry empty slots", () => {
    expect(ghepChuHintSchema.safeParse({ index: 0, filled: ["a", null], use: 1 }).success).toBe(true);
    expect(ghepChuHintSchema.safeParse({ index: 0, filled: [], use: 3 }).success).toBe(false);
  });
  it("sends the word, its topic, example and how many hints it takes", () => {
    const puzzle = buildGhepChu({ id: "w", word: "coffee", meaningVi: "cà phê", level: "A1", pos: "n", topic: "food", exampleEn: "I drink coffee." }, createRng(1));
    expect(puzzle).toMatchObject({ word: "coffee", pos: "n", topic: "food", exampleEn: "I drink coffee.", maxHints: 2 });
  });
});

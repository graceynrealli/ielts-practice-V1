import { describe, expect, it } from "vitest";
import { roundStartSchema, topicsResultSchema, wordSearchRoundCreatedSchema } from "./classic-api";

describe("roundStartSchema", () => {
  it("accepts the body of old clients, with no level or topic", () => {
    expect(roundStartSchema.parse({ game: "wordsearch" })).toEqual({ game: "wordsearch" });
  });

  it("accepts a level and a topic", () => {
    const body = { game: "wordsearch", level: "hard", topic: "travel" };
    expect(roundStartSchema.parse(body)).toEqual(body);
  });

  it("rejects an unknown level and a topic that is not lowercase letters", () => {
    expect(roundStartSchema.safeParse({ game: "wordsearch", level: "expert" }).success).toBe(false);
    expect(roundStartSchema.safeParse({ game: "wordsearch", topic: "Du lịch" }).success).toBe(false);
    expect(roundStartSchema.safeParse({ game: "wordsearch", topic: "" }).success).toBe(false);
  });
});

describe("Tìm từ responses", () => {
  const grid = {
    level: "easy",
    size: 8,
    cells: [["c", "a", "t"]],
    words: ["cat"],
    entries: [{ word: "cat", meaningVi: "con mèo", exampleEn: "A cat.", row: 0, col: 0 }],
  };

  it("parses a round", () => {
    const body = { roundId: "r1", game: "wordsearch", grid };
    expect(wordSearchRoundCreatedSchema.parse(body)).toEqual(body);
  });

  it("rejects a round without entries", () => {
    const old = { level: grid.level, size: grid.size, cells: grid.cells, words: grid.words };
    expect(wordSearchRoundCreatedSchema.safeParse({ roundId: "r1", game: "wordsearch", grid: old }).success).toBe(false);
  });

  it("parses the topic list", () => {
    const body = { topics: [{ key: "food", count: 12 }] };
    expect(topicsResultSchema.parse(body)).toEqual(body);
  });
});

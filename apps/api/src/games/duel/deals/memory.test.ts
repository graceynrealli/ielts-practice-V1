import { MEMORY_DUEL_RULES, type GameWord, type VocabLevel } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { memoryDealer } from "./memory";
import type { DealInput } from "./types";

const word = (id: string, text: string, meaningVi = `nghĩa ${id}`, level: VocabLevel = "A1"): GameWord => ({ id, word: text, meaningVi, level, topic: "food", pos: "n" });
const names = ["bread", "apple", "lemon", "grape", "pizza", "candy", "mango", "olive", "peach", "melon", "onion", "honey"];
const pool = names.map((name, i) => word(`w${i}`, name));
const input = (more: Partial<DealInput> = {}): DealInput => ({
  settings: { topic: null }, pool, levels: ["A1", "A1"], recentIds: [], memoryStyle: async () => "table", seed: 7, ...more,
});

describe("Lật thẻ dealer", () => {
  it("needs 8 words of at most 16 characters with their own word and meaning (FEAT-038 R10)", () => {
    expect(memoryDealer.canDeal(pool.slice(0, 8))).toBe(true);
    expect(memoryDealer.canDeal(pool.slice(0, 7))).toBe(false);
    const seven = pool.slice(0, 7);
    for (const extra of [
      word("x", "a".repeat(17)),
      word("x", "Bread "),
      word("x", "quince", seven[0]!.meaningVi.toUpperCase()),
    ]) expect(memoryDealer.canDeal([...seven, extra])).toBe(false);
  });

  it("takes phrases and short words, which the letter games do not", async () => {
    const mixed = [...pool.slice(0, 6), word("p1", "get along with"), word("p2", "ox")];
    expect(memoryDealer.canDeal(mixed)).toBe(true);
    const { cards } = await memoryDealer.deal(input({ pool: mixed }));
    expect(cards.map((c) => c.text)).toEqual(expect.arrayContaining(["get along with", "ox"]));
  });

  it("deals 8 pairs as 16 shuffled cards in the style in force", async () => {
    const deal = await memoryDealer.deal(input());
    expect(deal.style).toBe("table");
    expect(deal.cards).toHaveLength(MEMORY_DUEL_RULES.pairs * 2);
    const ids = [...new Set(deal.cards.map((c) => c.wordId))];
    expect(ids).toHaveLength(8);
    for (const id of ids) expect(deal.cards.filter((c) => c.wordId === id).map((c) => c.side).sort()).toEqual(["meaning", "word"]);
    expect(deal.cards.map((c) => c.cardId)).not.toEqual((await memoryDealer.deal(input({ seed: 8 }))).cards.map((c) => c.cardId));
  });

  it("never puts a repeated word or meaning on one board", async () => {
    const doubled = [...pool.slice(0, 8), word("d1", "bread"), word("d2", "quince", "nghĩa w1"), word("d3", "cocoa", " NGHĨA W2 ")];
    for (let seed = 0; seed < 20; seed += 1) {
      const { cards } = await memoryDealer.deal(input({ pool: doubled, seed }));
      const shown = cards.map((c) => `${c.side}:${c.text.trim().toLowerCase()}`);
      expect(new Set(shown).size).toBe(16);
    }
  });

  it("avoids the words either player met lately", async () => {
    const { cards } = await memoryDealer.deal(input({ recentIds: ["w0", "w1", "w2", "w3"] }));
    expect(cards.map((c) => c.wordId).filter((id) => ["w0", "w1", "w2", "w3"].includes(id))).toEqual([]);
  });

  it("deals at the level of the one who is further behind", async () => {
    const hard = names.map((name, i) => word(`h${i}`, `${name}s`, `khó ${i}`, "B2"));
    const { cards } = await memoryDealer.deal(input({ pool: [...pool, ...hard], levels: ["B2", "A1"] }));
    expect(cards.every((c) => c.wordId.startsWith("w"))).toBe(true);
  });

  it("lets either seat go first", async () => {
    const seats = new Set<number>();
    for (let seed = 0; seed < 20; seed += 1) seats.add((await memoryDealer.deal(input({ seed }))).firstSeat);
    expect([...seats].sort()).toEqual([0, 1]);
  });

  it("refuses when the words are too few", async () => {
    await expect(Promise.resolve().then(() => memoryDealer.deal(input({ pool: pool.slice(0, 7) })))).rejects.toThrow("Not enough words");
  });
});

import { DUEL_GAMES, type GameWord } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { DUEL_DEALERS } from "./index";
import { lowerLevel } from "./types";

const words = (lengths: number[]): GameWord[] => lengths.map((length, i) => ({ id: `w${i}`, word: "a".repeat(length), meaningVi: "nghĩa", level: "A1", topic: "food", pos: "n" }));

describe("duel dealers", () => {
  it("lets Ghép chữ deal only with enough words of its lengths", () => {
    expect(DUEL_DEALERS.ghepchu.canDeal(words([1, 1, 1, 1, 1, 1]))).toBe(false);
    expect(DUEL_DEALERS.ghepchu.canDeal(words([5, 5, 5, 5, 5, 5, 5, 5]))).toBe(true);
  });

  it("has a dealer for every game", () => {
    for (const game of DUEL_GAMES) expect(DUEL_DEALERS[game]).toMatchObject({ canDeal: expect.any(Function), deal: expect.any(Function) });
  });

  it("deals at the level of the one who is further behind", () => {
    expect(lowerLevel(["B2", "A2"])).toBe("A2");
  });
});

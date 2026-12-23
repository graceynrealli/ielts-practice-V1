import { describe, expect, it } from "vitest";
import { scoreBanChuRound } from "./xp";

const batchIds = Array.from({ length: 20 }, (_, i) => `w${i}`);

describe("scoreBanChuRound", () => {
  it("counts each word of the batch once and ignores unknown ids", () => {
    expect(scoreBanChuRound({ claimedIds: ["w1", "w1", "w2", "nope"], batchIds, elapsedMs: 90_000 })).toEqual({ wordsCounted: 2, xpEarned: 2 });
  });
  it("pays at most 8 XP a ván", () => {
    expect(scoreBanChuRound({ claimedIds: batchIds, batchIds, elapsedMs: 90_000 })).toEqual({ wordsCounted: 20, xpEarned: 8 });
  });
  it("counts no more than one word per whole second played", () => {
    expect(scoreBanChuRound({ claimedIds: batchIds, batchIds, elapsedMs: 3_900 })).toEqual({ wordsCounted: 3, xpEarned: 3, reason: "too_fast" });
  });
});

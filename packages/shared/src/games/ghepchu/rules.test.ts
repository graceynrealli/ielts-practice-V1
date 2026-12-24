import { describe, expect, it } from "vitest";
import {
  addHints, cleanStreak, ghepChuStars, giftAvailable, giftDay, hintTarget, maxHintsFor, outcomeOf, roundBonus,
  type LastGift, type Outcome, type WordState,
} from "./rules";

const state = (over: Partial<WordState> = {}): WordState => ({ wrong: 0, hints: [], solved: false, revealed: false, ...over });
const many = (outcome: Outcome, count: number): Outcome[] => Array<Outcome>(count).fill(outcome);
const HINT = { position: 0, letter: "a" };

describe("outcomeOf", () => {
  it("is null while the word is still being played", () => {
    expect(outcomeOf(state({ wrong: 1 }))).toBeNull();
  });
  it("tells clean, helped and revealed apart", () => {
    expect(outcomeOf(state({ solved: true }))).toBe("clean");
    expect(outcomeOf(state({ solved: true, wrong: 1 }))).toBe("helped");
    expect(outcomeOf(state({ solved: true, hints: [HINT] }))).toBe("helped");
    expect(outcomeOf(state({ revealed: true, wrong: 2 }))).toBe("revealed");
  });
});

describe("maxHintsFor", () => {
  it("never opens the last blank and stops at two", () => {
    expect([1, 2, 3, 5].map(maxHintsFor)).toEqual([0, 1, 2, 2]);
  });
});

describe("hintTarget", () => {
  const slots = [null, "o", null, null, "e", "e"];
  it("returns the first empty position", () => {
    expect(hintTarget("coffee", slots, [null, null, null])).toEqual({ position: 0, letter: "c" });
  });
  it("skips right letters and returns the first wrong one", () => {
    expect(hintTarget("coffee", slots, ["c", "x", null])).toEqual({ position: 2, letter: "f" });
  });
  it("handles a repeated letter by position", () => {
    expect(hintTarget("coffee", slots, ["c", null, null])).toEqual({ position: 2, letter: "f" });
  });
  it("never opens the last blank left for the learner", () => {
    expect(hintTarget("coffee", slots, ["c", "f", null])).toBeNull();
    expect(hintTarget("coffee", slots, ["x", "f", "f"])).toBeNull();
  });
  it("is null when every blank is right", () => {
    expect(hintTarget("coffee", slots, ["c", "f", "f"])).toBeNull();
  });
});

describe("cleanStreak", () => {
  it("counts clean words backwards from the last finished one", () => {
    const states = [state({ solved: true }), state({ solved: true, wrong: 1 }), state({ solved: true }), state({ solved: true }), state()];
    expect(cleanStreak(states, [0, 1, 2, 3])).toBe(2);
    expect(cleanStreak(states, [1, 0, 2])).toBe(2);
    expect(cleanStreak(states, [])).toBe(0);
  });
});

describe("ghepChuStars", () => {
  it("scores by clean words, then by words solved unaided by reveal", () => {
    expect(ghepChuStars([...many("clean", 9), "helped"])).toBe(3);
    expect(ghepChuStars([...many("clean", 6), ...many("helped", 4)])).toBe(2);
    expect(ghepChuStars([...many("revealed", 5), ...many("helped", 5)])).toBe(1);
    expect(ghepChuStars([...many("revealed", 6), ...many("helped", 4)])).toBe(0);
    expect(ghepChuStars([])).toBe(0);
  });
});

describe("roundBonus", () => {
  const bonus = (outcomes: Outcome[], isReview = false, tooFast = false) => roundBonus({ outcomes, isReview, tooFast });
  it("pays finishing and three stars", () => {
    expect(bonus(many("clean", 10))).toBe(3);
    expect(bonus(many("helped", 10))).toBe(1);
    expect(bonus(many("revealed", 10))).toBe(0);
  });
  it("pays a review only with three or more words, none revealed", () => {
    expect(bonus(many("helped", 3), true)).toBe(2);
    expect(bonus(many("clean", 2), true)).toBe(0);
    expect(bonus(["clean", "clean", "revealed"], true)).toBe(0);
  });
  it("pays nothing when the round was too fast", () => {
    expect(bonus(many("clean", 10), false, true)).toBe(0);
  });
});

describe("addHints", () => {
  it("stops at the bag limit", () => {
    expect(addHints(9, 3)).toEqual({ balance: 10, added: 1 });
    expect(addHints(10, 2)).toEqual({ balance: 10, added: 0 });
    expect(addHints(0, 2)).toEqual({ balance: 2, added: 2 });
  });
});

describe("giftAvailable", () => {
  const VN = 420;
  const at = (iso: string) => new Date(`${iso}+07:00`);
  const claimed = (iso: string) => ({ at: at(iso), day: giftDay(at(iso), VN) });
  it("is open to a learner who never claimed it", () => {
    expect(giftAvailable(null, at("2026-12-23T10:00:00"), VN)).toBe(true);
  });
  it("needs both a new local day and six hours", () => {
    const last = claimed("2026-12-23T23:00:00");
    expect(giftAvailable(last, at("2026-12-24T01:00:00"), VN)).toBe(false);
    expect(giftAvailable(last, at("2026-12-24T08:00:00"), VN)).toBe(true);
    expect(giftAvailable(claimed("2026-12-23T08:00:00"), at("2026-12-23T20:00:00"), VN)).toBe(false);
  });
  it("cannot be farmed by switching timezones", () => {
    const start = Date.UTC(2026, 11, 1);
    let last: LastGift | null = null;
    let claims = 0;
    for (let hour = 0; hour < 10 * 24; hour += 1) {
      const now = new Date(start + hour * 3_600_000);
      for (let offset = -720; offset <= 840; offset += 60) {
        if (!giftAvailable(last, now, offset)) continue;
        last = { at: now, day: giftDay(now, offset) };
        claims += 1;
      }
    }
    // Ten days, plus at most the two extra local days the offsets span.
    expect(claims).toBeLessThanOrEqual(12);
  });
});

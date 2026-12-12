import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "./memory-storage";
import { XP_TOTAL_KEY, cacheTotalXp, readCachedTotalXp, xpChipState } from "./xp-total";

describe("xpChipState", () => {
  it("is a placeholder while loading", () => {
    expect(xpChipState({ ready: false, totalXp: null })).toEqual({ kind: "loading" });
  });
  it("shows 0 XP when there is none yet, with a spoken label", () => {
    expect(xpChipState({ ready: true, totalXp: 0 })).toEqual({ kind: "value", value: 0, label: "Tổng 0 điểm XP" });
    expect(xpChipState({ ready: true, totalXp: 120 })).toMatchObject({ value: 120, label: "Tổng 120 điểm XP" });
  });
  it("hides the chip when the total is unknown", () => {
    expect(xpChipState({ ready: true, totalXp: null })).toEqual({ kind: "hidden" });
  });
});

describe("cached total", () => {
  it("round-trips and ignores junk", () => {
    const s = createMemoryStorage();
    expect(readCachedTotalXp(s)).toBeNull();
    cacheTotalXp(s, 40);
    expect(readCachedTotalXp(s)).toBe(40);
    s.setItem(XP_TOTAL_KEY, "-3");
    expect(readCachedTotalXp(s)).toBeNull();
    s.setItem(XP_TOTAL_KEY, "abc");
    expect(readCachedTotalXp(s)).toBeNull();
  });
});

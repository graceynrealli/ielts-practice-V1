import { describe, expect, it } from "vitest";
import { bonusLine, firstWinLine } from "./xp-text";

describe("first-ván bonus lines", () => {
  it("says what can be won before a ván, or that it is taken", () => {
    expect(firstWinLine({ xp: 5, claimed: false })).toBe("Ván đầu hôm nay: thưởng +5 XP");
    expect(firstWinLine({ xp: 5, claimed: true })).toBe("Đã nhận thưởng ván đầu hôm nay");
  });

  it("says nothing when the bonus is off or unknown", () => {
    expect(firstWinLine({ xp: 0, claimed: false })).toBeNull();
    expect(firstWinLine({ xp: 0, claimed: true })).toBeNull();
    expect(firstWinLine(null)).toBeNull();
  });

  it("shows a bonus line after a ván only when some was added", () => {
    expect(bonusLine(3)).toBe("Thưởng ván đầu ngày +3 XP");
    expect(bonusLine(0)).toBeNull();
    expect(bonusLine(undefined)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { xpLineFor, xpLineText } from "./xp-line";

const base = { mode: "full", passed: true, receipt: null, sync: "idle" } as const;

describe("xpLineFor", () => {
  it("shows +X XP on a first pass", () => {
    const line = xpLineFor({ ...base, receipt: { xpAwarded: 20, firstPass: true, totalXp: 50 } });
    expect(line).toEqual({ kind: "earned", xp: 20 });
    expect(xpLineText(line)).toBe("Nhận thêm 20 điểm XP");
  });
  it("shows nothing for a first pass worth 0 (D11)", () => {
    expect(xpLineFor({ ...base, receipt: { xpAwarded: 0, firstPass: true, totalXp: 5 } })).toEqual({ kind: "none" });
  });
  it("says it was already received on a repeat pass", () => {
    const line = xpLineFor({ ...base, receipt: { xpAwarded: 0, firstPass: false, totalXp: 5 } });
    expect(xpLineText(line)).toBe("Bạn đã nhận XP của mức này rồi");
  });
  it("never shows XP for a fail or a retry, even with a receipt", () => {
    const receipt = { xpAwarded: 20, firstPass: true, totalXp: 20 };
    expect(xpLineFor({ ...base, passed: false, receipt })).toEqual({ kind: "none" });
    expect(xpLineFor({ ...base, mode: "retry", receipt })).toEqual({ kind: "none" });
  });
  it("waits while saving, and explains when the send is pending", () => {
    expect(xpLineText(xpLineFor({ ...base, sync: "saving" }))).toBe("Đang tính XP...");
    expect(xpLineText(xpLineFor({ ...base, sync: "pending" }))).toBe("XP sẽ cập nhật khi đồng bộ");
    expect(xpLineText(xpLineFor(base))).toBeNull();
  });
});

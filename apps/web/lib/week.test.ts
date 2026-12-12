import { describe, expect, it } from "vitest";
import { countToday, weekActivity } from "./week";

const VN = 420;

describe("weekActivity", () => {
  // Wednesday 2026-12-09, 10:00 in Vietnam
  const now = new Date("2026-12-09T03:00:00Z");

  it("starts the week on Monday and marks today", () => {
    const days = weekActivity([], now, VN);
    expect(days.map((d) => d.label)).toEqual(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
    expect(days.map((d) => d.today)).toEqual([false, false, true, false, false, false, false]);
    expect(days.every((d) => !d.active)).toBe(true);
  });

  it("marks days with attempts and ignores other weeks and junk", () => {
    const days = weekActivity(["2026-12-07T05:00:00Z", "2026-12-09T01:00:00Z", "2026-12-06T05:00:00Z", "nope"], now, VN);
    expect(days.map((d) => d.active)).toEqual([true, false, true, false, false, false, false]);
  });

  it("uses the Vietnam date, not the UTC date", () => {
    // 2026-12-08T18:00Z is 01:00 on Wednesday in Vietnam
    const days = weekActivity(["2026-12-08T18:00:00Z"], now, VN);
    expect(days[2]?.active).toBe(true);
    expect(days[1]?.active).toBe(false);
  });

  it("puts Sunday at the end of the week", () => {
    const sunday = new Date("2026-12-13T03:00:00Z");
    expect(weekActivity([], sunday, VN).map((d) => d.today)).toEqual([false, false, false, false, false, false, true]);
  });
});

describe("countToday", () => {
  it("counts only today's local dates", () => {
    const now = new Date("2026-12-09T03:00:00Z");
    expect(countToday(["2026-12-09T01:00:00Z", "2026-12-08T18:00:00Z", "2026-12-08T10:00:00Z"], now, VN)).toBe(2);
  });
});

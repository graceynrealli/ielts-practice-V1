import { bestScore, todayIndex, weekActivity } from "../lib/week";

const TZ = 420; // UTC+7
// Thursday 2026-12-10 10:00 in UTC+7
const now = new Date("2026-12-10T03:00:00Z");

describe("weekActivity", () => {
  it("marks the days with attempts, Monday first", () => {
    const days = weekActivity(["2026-12-07T05:00:00Z", "2026-12-09T05:00:00Z", "2026-12-09T08:00:00Z"], now, TZ);
    expect(days).toEqual([true, false, true, false, false, false, false]);
    expect(todayIndex(now, TZ)).toBe(3);
  });
  it("uses the learner's zone for the day boundary", () => {
    // 2026-12-06 18:00Z is already Monday 07 01:00 in UTC+7
    expect(weekActivity(["2026-12-06T18:00:00Z"], now, TZ)[0]).toBe(true);
    // 2026-12-06 16:00Z is still Sunday 06 (last week)
    expect(weekActivity(["2026-12-06T16:00:00Z"], now, TZ).some(Boolean)).toBe(false);
  });
  it("ignores last week, the future and invalid dates", () => {
    const days = weekActivity(["2026-12-01T05:00:00Z", "2026-12-12T05:00:00Z", "nope"], now, TZ);
    expect(days.some(Boolean)).toBe(false);
  });
  it("on a Sunday the week ends today", () => {
    const sunday = new Date("2026-12-13T03:00:00Z");
    expect(todayIndex(sunday, TZ)).toBe(6);
    expect(weekActivity(["2026-12-13T01:00:00Z"], sunday, TZ)[6]).toBe(true);
  });
});

describe("bestScore", () => {
  it("is the highest score, or null when none", () => {
    expect(bestScore([null, 80, 100, 60])).toBe(100);
    expect(bestScore([null])).toBeNull();
    expect(bestScore([])).toBeNull();
  });
});

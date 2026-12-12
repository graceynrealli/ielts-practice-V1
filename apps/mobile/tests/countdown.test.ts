import { hasExpired, nextAnnouncement, remainingFraction, remainingSeconds, urgencyOf, type Milestone } from "../components/practice/countdown";

describe("countdown helpers", () => {
  it("rounds the remaining seconds up and never goes below 0", () => {
    expect(remainingSeconds(20_000, 0)).toBe(20);
    expect(remainingSeconds(20_000, 100)).toBe(20);
    expect(remainingSeconds(20_000, 19_001)).toBe(1);
    expect(remainingSeconds(20_000, 20_000)).toBe(0);
    expect(remainingSeconds(20_000, 25_000)).toBe(0);
  });

  it("computes the share left, clamped to 0..1", () => {
    expect(remainingFraction(20_000, 0, 20)).toBe(1);
    expect(remainingFraction(20_000, 10_000, 20)).toBe(0.5);
    expect(remainingFraction(20_000, 30_000, 20)).toBe(0);
    expect(remainingFraction(20_000, -5_000, 20)).toBe(1);
    expect(remainingFraction(0, 0, 0)).toBe(0);
  });

  it("is calm above 10 s, warn at 10 s or less, crit at 5 s or less", () => {
    expect(urgencyOf(30)).toBe("calm");
    expect(urgencyOf(11)).toBe("calm");
    expect(urgencyOf(10)).toBe("warn");
    expect(urgencyOf(6)).toBe("warn");
    expect(urgencyOf(5)).toBe("crit");
    expect(urgencyOf(0)).toBe("crit");
  });

  it("expires exactly at the deadline", () => {
    expect(hasExpired(1000, 999)).toBe(false);
    expect(hasExpired(1000, 1000)).toBe(true);
  });

  it("announces 10 s and 5 s once each, and nothing in between", () => {
    const said: Milestone[] = [];
    const run = (s: number) => {
      const due = nextAnnouncement(s, said);
      if (due) said.push(due.milestone);
      return due?.message ?? null;
    };
    expect(run(20)).toBeNull();
    expect(run(11)).toBeNull();
    expect(run(10)).toBe("Còn 10 giây");
    expect(run(10)).toBeNull();
    expect(run(9)).toBeNull();
    expect(run(6)).toBeNull();
    expect(run(5)).toBe("Còn 5 giây");
    expect(run(4)).toBeNull();
    expect(run(0)).toBeNull();
  });

  it("starting under 10 s speaks only the nearest milestone", () => {
    expect(nextAnnouncement(8, [])?.message).toBe("Còn 10 giây");
    expect(nextAnnouncement(4, [])?.message).toBe("Còn 5 giây");
  });
});

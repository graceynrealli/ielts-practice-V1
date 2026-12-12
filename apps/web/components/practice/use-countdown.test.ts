import { describe, expect, it } from "vitest";
import { announcementFor, remainingFraction, remainingSeconds, urgencyOf } from "./use-countdown";

describe("countdown helpers", () => {
  it("rounds remaining seconds up and never goes below 0", () => {
    expect(remainingSeconds(10_000, 0)).toBe(10);
    expect(remainingSeconds(10_000, 9_001)).toBe(1);
    expect(remainingSeconds(10_000, 10_000)).toBe(0);
    expect(remainingSeconds(10_000, 12_000)).toBe(0);
  });

  it("clamps the fraction to 0..1", () => {
    expect(remainingFraction(10, 20)).toBe(0.5);
    expect(remainingFraction(30, 20)).toBe(1);
    expect(remainingFraction(-1, 20)).toBe(0);
    expect(remainingFraction(5, 0)).toBe(0);
  });

  it("flags urgency at 10 and 5 seconds", () => {
    expect(urgencyOf(11)).toBe("ok");
    expect(urgencyOf(10)).toBe("warn");
    expect(urgencyOf(6)).toBe("warn");
    expect(urgencyOf(5)).toBe("low");
    expect(urgencyOf(0)).toBe("low");
  });

  it("announces only inside the 10s and 5s windows with stable text", () => {
    expect(announcementFor(20)).toBe("");
    expect(announcementFor(10)).toBe("Còn 10 giây");
    expect(announcementFor(7)).toBe("Còn 10 giây");
    expect(announcementFor(5)).toBe("Còn 5 giây");
    expect(announcementFor(1)).toBe("Còn 5 giây");
    expect(announcementFor(0)).toBe("");
  });
});

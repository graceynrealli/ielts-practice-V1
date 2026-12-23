import { describe, expect, it } from "vitest";
import { isPermanentSendError, roundCompleteSchema, roundDurationMs } from "../classic-api";
import { memoryWordsShown } from "./rules";

describe("memoryWordsShown", () => {
  it("counts every board up to the one the learner was on", () => {
    expect(memoryWordsShown(0, 34)).toBe(4);
    expect(memoryWordsShown(3, 34)).toBe(4);
    expect(memoryWordsShown(4, 34)).toBe(10);
    expect(memoryWordsShown(10, 34)).toBe(18);
    expect(memoryWordsShown(34, 34)).toBe(34);
  });
  it("never exceeds what was dealt", () => {
    expect(memoryWordsShown(10, 10)).toBe(10);
  });
});

describe("isPermanentSendError", () => {
  it("is true when the server refuses the result itself", () => {
    for (const status of [400, 403, 404, 409, 413]) expect(isPermanentSendError({ status })).toBe(true);
  });
  it("is false when sending again can work", () => {
    for (const status of [200, 401, 408, 429, 500, 502, 503]) expect(isPermanentSendError({ status })).toBe(false);
    expect(isPermanentSendError(new TypeError("Network request failed"))).toBe(false);
    expect(isPermanentSendError(undefined)).toBe(false);
  });
});

describe("roundDurationMs", () => {
  it("is the time since the start", () => {
    expect(roundDurationMs(1000, 61_000)).toBe(60_000);
  });
  it("stays inside what the API accepts after a very long pause", () => {
    const durationMs = roundDurationMs(0, 3 * 60 * 60 * 1000);
    expect(roundCompleteSchema.safeParse({ durationMs }).success).toBe(true);
    expect(roundDurationMs(5000, 0)).toBe(0);
  });
});

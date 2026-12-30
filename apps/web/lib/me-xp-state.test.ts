import { describe, expect, it } from "vitest";
import { xpViewState } from "./me-summary";

const none = { easy: 0, medium: 0, hard: 0 };

describe("xpViewState", () => {
  it("is loading before the first answer", () => {
    expect(xpViewState(false, null, undefined)).toBe("loading");
  });
  it("is an error, not empty, when the split could not be loaded", () => {
    expect(xpViewState(true, null, undefined)).toBe("error");
  });
  it("is empty only when every number is zero", () => {
    expect(xpViewState(true, none, 0)).toBe("empty");
    expect(xpViewState(true, none, 5)).toBe("ready");
    expect(xpViewState(true, { ...none, easy: 1 }, undefined)).toBe("ready");
  });
});

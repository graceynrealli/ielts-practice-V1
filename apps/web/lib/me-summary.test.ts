import { describe, expect, it } from "vitest";
import { currentLevelValue } from "./me-summary";

describe("currentLevelValue", () => {
  it("names the first level that is not finished", () => {
    expect(currentLevelValue([{ level: "A1", completed: 3, total: 16 }, { level: "A2", completed: 0, total: 5 }])).toBe("A1 · 3/16");
    expect(currentLevelValue([{ level: "A1", completed: 16, total: 16 }, { level: "A2", completed: 1, total: 5 }])).toBe("A2 · 1/5");
  });
  it("keeps the last level with lessons when all are finished", () => {
    expect(currentLevelValue([{ level: "A1", completed: 2, total: 2 }, { level: "B1", completed: 0, total: 0 }])).toBe("A1 · 2/2");
  });
  it("is empty without lessons", () => {
    expect(currentLevelValue([])).toBe("");
  });
});

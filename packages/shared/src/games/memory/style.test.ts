import { describe, expect, it } from "vitest";
import { MEMORY_STYLES, memoryCellSize, memoryStyleSchema } from "./style";

describe("memory board styles", () => {
  it("has the four styles the admin can choose", () => {
    expect(MEMORY_STYLES).toEqual(["cards", "seeds", "hive", "table"]);
    expect(memoryStyleSchema.safeParse("cube").success).toBe(false);
  });
  it("keeps the card shape and fits the space, whichever side is tighter", () => {
    expect(memoryCellSize("cards", { width: 324, height: 900 }, 4, 4, 8)).toEqual({ width: 75, height: 100 });
    expect(memoryCellSize("cards", { width: 900, height: 424 }, 4, 4, 8)).toEqual({ width: 75, height: 100 });
    expect(memoryCellSize("seeds", { width: 324, height: 900 }, 4, 4, 8)).toEqual({ width: 75, height: 75 });
  });
  it("leaves room for the half cell shift of the honeycomb", () => {
    const { width, height } = memoryCellSize("hive", { width: 464, height: 900 }, 4, 4, 4);
    expect(width).toBe(100);
    expect(height).toBeCloseTo(100 / 0.866, 1);
  });
});

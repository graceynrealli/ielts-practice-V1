import type { ProgressEntry } from "@ielts/shared";
import { mascotSide, nodeState, pathOffset } from "../lib/path-layout";

const entry = (lessonId: string, status: ProgressEntry["status"]): ProgressEntry => ({ lessonId, status, score: null, updatedAt: "2026-12-01T00:00:00Z" });

describe("pathOffset", () => {
  it("winds left and right and repeats every six nodes on a wide screen", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => pathOffset(i, 390))).toEqual([0, -46, 46, -30, 30, 0, 0, -46]);
  });
  it("never pushes a node off a narrow screen", () => {
    for (let i = 0; i < 12; i++) {
      const x = pathOffset(i, 320);
      expect(Math.abs(x) + 82 / 2).toBeLessThanOrEqual(320 / 2 - 16);
    }
  });
  it("copes with negative index and tiny width", () => {
    expect(pathOffset(-1, 390)).toBe(0);
    expect(pathOffset(1, 50)).toBe(0);
  });
});

describe("nodeState", () => {
  const progress = new Map([["a", entry("a", "completed")], ["b", entry("b", "in_progress")]]);
  it("completed is done, the continue target is current, the rest todo", () => {
    expect(nodeState("a", "b", progress)).toBe("done");
    expect(nodeState("b", "b", progress)).toBe("current");
    expect(nodeState("c", "b", progress)).toBe("todo");
  });
  it("completed wins over current", () => {
    expect(nodeState("a", "a", progress)).toBe("done");
  });
  it("without progress everything is todo", () => {
    expect(nodeState("b", "b", null)).toBe("todo");
  });
});

describe("mascotSide", () => {
  it("goes to the free side", () => {
    expect(mascotSide(-30)).toBe("right");
    expect(mascotSide(0)).toBe("right");
    expect(mascotSide(46)).toBe("left");
  });
});

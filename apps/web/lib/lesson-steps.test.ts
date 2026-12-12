import type { LessonSegment } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import {
  buildSteps, initialStepState, parseStepHash, stepFraction, stepHash, stepReducer, stepStatus,
} from "./lesson-steps";

const seg = (n: number): LessonSegment => ({ id: `seg-${n}`, title: `Phần ${n}`, sections: [] });

describe("buildSteps", () => {
  it("appends the practice step only when the lesson has questions", () => {
    expect(buildSteps([seg(0), seg(1)], true).map((s) => s.kind)).toEqual(["segment", "segment", "practice"]);
    expect(buildSteps([seg(0)], false).map((s) => s.kind)).toEqual(["segment"]);
    expect(buildSteps([], true).map((s) => s.kind)).toEqual(["practice"]);
  });
});

describe("stepReducer", () => {
  it("moves next and prev and stops at both ends", () => {
    let s = initialStepState(3);
    s = stepReducer(s, { type: "prev" });
    expect(s.current).toBe(0);
    s = stepReducer(s, { type: "next" });
    s = stepReducer(s, { type: "next" });
    s = stepReducer(s, { type: "next" });
    expect(s.current).toBe(2);
  });

  it("marks left steps done and the current one current", () => {
    let s = initialStepState(4);
    s = stepReducer(s, { type: "next" });
    s = stepReducer(s, { type: "goto", index: 3 });
    expect([0, 1, 2, 3].map((i) => stepStatus(s, i))).toEqual(["done", "done", "todo", "current"]);
    s = stepReducer(s, { type: "prev" });
    expect(stepStatus(s, 3)).toBe("done");
  });

  it("clamps goto and ignores junk", () => {
    const s = initialStepState(3, 1);
    expect(stepReducer(s, { type: "goto", index: 99 }).current).toBe(2);
    expect(stepReducer(s, { type: "goto", index: -4 }).current).toBe(0);
    expect(stepReducer(s, { type: "goto", index: Number.NaN })).toBe(s);
  });

  it("reset jumps without marking earlier steps as read", () => {
    const s = stepReducer(initialStepState(4), { type: "reset", index: 2 });
    expect(s.current).toBe(2);
    expect([0, 1, 2, 3].map((i) => stepStatus(s, i))).toEqual(["todo", "todo", "current", "todo"]);
  });

  it("starts at a clamped index", () => {
    expect(initialStepState(3, 9).current).toBe(2);
    expect(initialStepState(0).current).toBe(0);
  });
});

describe("stepFraction", () => {
  it("fills current/count", () => {
    expect(stepFraction(initialStepState(6, 1))).toBeCloseTo(2 / 6);
    expect(stepFraction(initialStepState(0))).toBe(0);
  });
});

describe("hash", () => {
  it("parses #phan-n into an index", () => {
    expect(parseStepHash("#phan-2", 6)).toBe(1);
    expect(parseStepHash("#phan-6", 6)).toBe(5);
  });

  it("rejects missing, out of range and malformed hashes", () => {
    for (const h of ["", "#", "#phan-0", "#phan-7", "#phan-x", "#phan-2x", "phan-2", "#phan--1"]) {
      expect(parseStepHash(h, 6)).toBeNull();
    }
  });

  it("round-trips with stepHash", () => {
    expect(parseStepHash(stepHash(3), 6)).toBe(3);
  });
});

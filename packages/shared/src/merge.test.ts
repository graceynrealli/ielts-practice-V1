import { describe, expect, it } from "vitest";
import type { ProgressEntry } from "./api";
import { mergeProgress } from "./merge";

const e = (
  lessonId: string,
  status: ProgressEntry["status"],
  score: number | null,
  updatedAt = "2026-01-01T00:00:00.000Z",
): ProgressEntry => ({ lessonId, status, score, updatedAt });

describe("mergeProgress", () => {
  it("completed beats in_progress and is uploaded when local wins", () => {
    const r = mergeProgress([e("a", "completed", 5)], [e("a", "in_progress", 5)]);
    expect(r.merged).toHaveLength(1);
    expect(r.merged[0]?.status).toBe("completed");
    expect(r.toUpload.map((x) => x.lessonId)).toEqual(["a"]);
  });

  it("keeps remote completed when local is in_progress", () => {
    const remote = [e("a", "completed", 8)];
    const r = mergeProgress([e("a", "in_progress", 9)], remote);
    expect(r.merged[0]?.status).toBe("completed");
    expect(r.merged[0]?.score).toBe(9);
    expect(r.toUpload[0]?.status).toBe("completed");
  });

  it("takes the higher score and falls back when one side is null", () => {
    expect(mergeProgress([e("a", "completed", 7)], [e("a", "completed", 4)]).merged[0]?.score).toBe(7);
    expect(mergeProgress([e("a", "completed", null)], [e("a", "completed", 4)]).merged[0]?.score).toBe(4);
    expect(mergeProgress([e("a", "completed", 4)], [e("a", "completed", null)]).merged[0]?.score).toBe(4);
    expect(mergeProgress([e("a", "completed", null)], [e("a", "completed", null)]).merged[0]?.score).toBeNull();
  });

  it("never lowers remote progress", () => {
    const remote = [e("a", "completed", 9)];
    const r = mergeProgress([e("a", "in_progress", 2)], remote);
    expect(r.merged).toEqual(remote);
    expect(r.toUpload).toEqual([]);
  });

  it("handles lessons present on only one side", () => {
    const local = [e("a", "in_progress", null)];
    const remote = [e("b", "completed", 6)];
    const r = mergeProgress(local, remote);
    expect(r.merged.map((x) => x.lessonId).sort()).toEqual(["a", "b"]);
    expect(r.toUpload).toEqual(local);
  });

  it("returns empty results when both sides are empty", () => {
    expect(mergeProgress([], [])).toEqual({ merged: [], toUpload: [] });
  });

  it("returns empty toUpload when both sides are equal", () => {
    const same = [e("a", "completed", 5), e("b", "in_progress", null)];
    const r = mergeProgress(same, same.map((x) => ({ ...x })));
    expect(r.toUpload).toEqual([]);
    expect(r.merged).toHaveLength(2);
  });

  it("does not mutate inputs", () => {
    const local = [e("a", "completed", 5)];
    const remote = [e("a", "in_progress", 1)];
    const l = structuredClone(local);
    const m = structuredClone(remote);
    mergeProgress(local, remote);
    expect(local).toEqual(l);
    expect(remote).toEqual(m);
  });
});

describe("mergeProgress levels and highestDifficulty (AC15)", () => {
  const withLevels = (
    base: ProgressEntry,
    levels: NonNullable<ProgressEntry["levels"]>,
    highestDifficulty: ProgressEntry["highestDifficulty"] = null,
  ): ProgressEntry => ({ ...base, levels, highestDifficulty });

  it("passed beats attempted per difficulty and best score is the max, nothing is lost", () => {
    const local = withLevels(e("a", "completed", 100), [
      { difficulty: "easy", status: "passed", bestScore: 100 },
      { difficulty: "hard", status: "attempted", bestScore: 40 },
    ], "easy");
    const remote = withLevels(e("a", "completed", 100), [
      { difficulty: "easy", status: "attempted", bestScore: 70 },
      { difficulty: "medium", status: "passed", bestScore: 100 },
      { difficulty: "hard", status: "attempted", bestScore: 60 },
    ], "medium");
    const r = mergeProgress([local], [remote]);
    expect(r.merged[0]?.levels).toEqual([
      { difficulty: "easy", status: "passed", bestScore: 100 },
      { difficulty: "medium", status: "passed", bestScore: 100 },
      { difficulty: "hard", status: "attempted", bestScore: 60 },
    ]);
    expect(r.merged[0]?.highestDifficulty).toBe("medium");
    expect(r.toUpload).toHaveLength(1);
  });

  it("highestDifficulty only goes up", () => {
    const local = withLevels(e("a", "completed", 100), [], "easy");
    const remote = withLevels(e("a", "completed", 100), [], "hard");
    const r = mergeProgress([local], [remote]);
    expect(r.merged[0]?.highestDifficulty).toBe("hard");
    expect(r.toUpload).toEqual([]);
    expect(mergeProgress([remote], [local]).merged[0]?.highestDifficulty).toBe("hard");
  });

  it("a guest-only lesson keeps its levels and is uploaded", () => {
    const local = withLevels(e("a", "completed", 100), [{ difficulty: "easy", status: "passed", bestScore: 100 }], "easy");
    const r = mergeProgress([local], []);
    expect(r.merged).toEqual([local]);
    expect(r.toUpload).toEqual([local]);
  });

  it("uploads when only the local levels add something (same status and score)", () => {
    const local = withLevels(e("a", "completed", 100), [{ difficulty: "hard", status: "passed", bestScore: 100 }], "hard");
    const remote = e("a", "completed", 100);
    const r = mergeProgress([local], [remote]);
    expect(r.toUpload).toHaveLength(1);
    expect(r.merged[0]).toMatchObject({ highestDifficulty: "hard", levels: [{ difficulty: "hard", status: "passed" }] });
  });

  it("merging is idempotent: a second run uploads nothing and gives the same result", () => {
    const local = withLevels(e("a", "completed", 100), [{ difficulty: "easy", status: "passed", bestScore: 100 }], "easy");
    const remote = withLevels(e("a", "in_progress", 50), [{ difficulty: "medium", status: "attempted", bestScore: 50 }]);
    const first = mergeProgress([local], [remote]);
    const second = mergeProgress([local], first.merged);
    expect(second.merged).toEqual(first.merged);
    expect(second.toUpload).toEqual([]);
  });

  it("entries without the new fields (old data) merge as before and gain none", () => {
    const r = mergeProgress([e("a", "completed", 5)], [e("a", "in_progress", 5)]);
    expect(r.merged[0]).not.toHaveProperty("levels");
    expect(r.merged[0]).not.toHaveProperty("highestDifficulty");
  });

  it("does not mutate level arrays of the inputs", () => {
    const local = withLevels(e("a", "completed", 5), [{ difficulty: "easy", status: "passed", bestScore: 5 }], "easy");
    const remote = withLevels(e("a", "in_progress", 1), [{ difficulty: "easy", status: "attempted", bestScore: 1 }]);
    const l = structuredClone(local);
    const m = structuredClone(remote);
    mergeProgress([local], [remote]);
    expect(local).toEqual(l);
    expect(remote).toEqual(m);
  });
});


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

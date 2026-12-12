import { act, renderHook } from "@testing-library/react-native";
import type { LessonSegment } from "@ielts/shared";
import { buildSteps, clampIndex, pillState, stepperView, useStepper } from "../lib/lesson-steps";

const seg = (n: number): LessonSegment => ({ id: `seg-${n}`, title: `Phần ${n}`, sections: [] });
const segments = [seg(1), seg(2), seg(3)];

describe("buildSteps", () => {
  it("adds a Bài tập step only when practice is available", () => {
    expect(buildSteps(segments, false).map((s) => s.title)).toEqual(["Phần 1", "Phần 2", "Phần 3"]);
    const withPractice = buildSteps(segments, true);
    expect(withPractice.map((s) => s.title)).toEqual(["Phần 1", "Phần 2", "Phần 3", "Bài tập"]);
    expect(withPractice[3]?.kind).toBe("practice");
  });
});

describe("clampIndex", () => {
  it("stays inside the range", () => {
    expect(clampIndex(-3, 4)).toBe(0);
    expect(clampIndex(9, 4)).toBe(3);
    expect(clampIndex(2.7, 4)).toBe(2);
    expect(clampIndex(NaN, 4)).toBe(0);
    expect(clampIndex(5, 0)).toBe(0);
  });
});

describe("pillState", () => {
  it("marks done, current and todo", () => {
    expect([0, 1, 2].map((i) => pillState(i, 1))).toEqual(["done", "current", "todo"]);
  });
});

describe("stepperView", () => {
  const steps = buildSteps(segments, true);
  it("first step: no back, next label names the next step", () => {
    const v = stepperView(steps, 0);
    expect(v).toMatchObject({ index: 0, count: 4, canBack: false, isLast: false, nextLabel: "Tiếp: Phần 2 →", fraction: 0.25 });
    expect(v.progressLabel).toBe("Phần 1/4: Phần 1");
  });
  it("step before the last points to Bài tập", () => {
    expect(stepperView(steps, 2).nextLabel).toBe("Tiếp: Bài tập →");
  });
  it("last step: no next label, full bar; out-of-range index is clamped", () => {
    const v = stepperView(steps, 99);
    expect(v).toMatchObject({ index: 3, isLast: true, nextLabel: null, canBack: true, fraction: 1 });
  });
  it("handles an empty lesson", () => {
    expect(stepperView([], 0)).toMatchObject({ index: 0, count: 0, isLast: true, nextLabel: null, fraction: 0, progressLabel: "" });
  });
});

describe("useStepper", () => {
  it("moves with next/prev without leaving the range", async () => {
    const { result } = await renderHook(() => useStepper(3));
    await act(() => result.current.prev());
    expect(result.current.index).toBe(0);
    await act(() => result.current.next());
    await act(() => result.current.next());
    await act(() => result.current.next());
    expect(result.current.index).toBe(2);
    await act(() => result.current.go(1));
    expect(result.current.index).toBe(1);
  });
  it("returns to the first step when the number of steps changes", async () => {
    const { result, rerender } = await renderHook(({ n }: { n: number }) => useStepper(n), { initialProps: { n: 3 } });
    await act(() => result.current.next());
    await rerender({ n: 5 });
    expect(result.current.index).toBe(0);
  });
});

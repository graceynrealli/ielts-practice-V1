// @vitest-environment jsdom
import type { Exercise } from "@ielts/shared";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExerciseEditor } from "./exercise-editor";

afterEach(cleanup);

describe("ExerciseEditor choice answers", () => {
  it("keeps one radio group per question, even when two questions look the same", () => {
    const item = { prompt: "Chọn đáp án", options: ["a", "b"], explanation: "e" };
    const exercise: Exercise = { type: "choice", difficulty: "easy", title: "t", instruction: "i", items: [{ ...item, answer: 0 }, { ...item, answer: 1 }] };
    render(<ExerciseEditor exercise={exercise} index={0} count={1} onChange={vi.fn()} onMove={vi.fn()} onRemove={vi.fn()} />);
    const radios = screen.getAllByRole<HTMLInputElement>("radio");
    expect(new Set(radios.map((r) => r.name)).size).toBe(2);
    expect(radios.map((r) => r.checked)).toEqual([true, false, false, true]);
  });
});

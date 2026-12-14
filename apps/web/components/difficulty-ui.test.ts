import { initialState, type Exercise, type PracticeResult, type PracticeState } from "@ielts/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LessonRow } from "./lesson-row";
import { ResultView } from "./practice/result-view";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const lesson = { id: "a", slug: "so-huu", title: "Tính từ sở hữu", order: 1 };
const entry = { lessonId: "a", status: "completed", score: 100, updatedAt: "2026-01-01T00:00:00Z" } as const;

describe("LessonRow badge (AC12)", () => {
  it("shows the highest passed difficulty on a completed lesson, in words", () => {
    const html = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "done", offset: 0, entry: { ...entry, highestDifficulty: "medium" } }));
    expect(html).toContain("lv-badge-medium");
    expect(html).toContain("Vừa");
    expect(html).toContain("Cấp cao nhất: Vừa");
  });
  it("shows no badge when the highest level is unknown (lesson done before FEAT-014)", () => {
    const html = renderToStaticMarkup(createElement(LessonRow, { lesson, state: "done", offset: 0, entry: { ...entry, highestDifficulty: null } }));
    expect(html).not.toContain("lv-badge");
  });
});

const choice = (difficulty: "easy" | "medium" | "hard"): Exercise =>
  ({ type: "choice", title: "t", instruction: "i", difficulty, items: [{ prompt: "p", options: ["a", "b"], answer: 0 }] }) as unknown as Exercise;

const result = (correct: boolean): PracticeResult =>
  ({ levelIndex: 0, itemIndex: 0, correct, response: { kind: "choice", index: correct ? 0 : 1 } }) as unknown as PracticeResult;

const finished = (correct: boolean, mode: "full" | "retry" = "full"): PracticeState => ({
  ...initialState([choice("easy")]), phase: "finished", mode, results: [result(correct)],
});

const view = (props: Partial<Parameters<typeof ResultView>[0]> & { state: PracticeState }) =>
  renderToStaticMarkup(createElement(ResultView, {
    lessonSlug: "so-huu", difficulty: "easy", exercises: [choice("easy")], firstRun: null, nextSlug: "bai-sau",
    onRetryWrong: () => undefined, onRestart: () => undefined, ...props,
  }));

describe("ResultView with a level (AC10, AC38)", () => {
  it("passed: level name, Đạt, +X XP, next lesson and pick another level", () => {
    const html = view({ state: finished(true), xpLine: { kind: "earned", xp: 20 } });
    expect(html).toContain("Cấp Dễ");
    expect(html).toContain("Đạt");
    expect(html).toContain("+20");
    expect(html).toContain("Nhận thêm 20 điểm XP");
    expect(html).toContain("Sang bài tiếp theo");
    expect(html).toContain('href="/lessons/bai-sau"');
    expect(html).not.toContain("/lessons/bai-sau/practice");
    expect(html).toContain("Chọn cấp khác");
    expect(html).toContain('href="/lessons/so-huu/practice"');
    expect(html).toContain("Ôn lại cấp này");
    expect(html).not.toContain("Làm lại câu sai");
  });

  it("passed: offers the harder cấp when it exists", () => {
    const html = view({ state: finished(true), availableLevels: ["easy", "medium"] });
    expect(html).toContain("Khó hơn: cấp Vừa");
    expect(html).toContain('href="/lessons/so-huu/practice/medium"');
  });

  it("passed again: no +XP, says it was received", () => {
    const html = view({ state: finished(true), xpLine: { kind: "already" } });
    expect(html).toContain("Bạn đã nhận XP của cấp này rồi");
    expect(html).not.toContain("pr-stat-xp");
  });

  it("failed: Chưa đạt, redo the level first, retry wrong, pick another; no XP", () => {
    const html = view({ state: finished(false) });
    expect(html).toContain("Chưa đạt");
    expect(html.indexOf("Làm lại câu sai")).toBeLessThan(html.indexOf("Ôn lại cấp này"));
    expect(html.indexOf("Ôn lại cấp này")).toBeLessThan(html.indexOf("Sang bài tiếp theo"));
    expect(html).not.toContain("XP");
    expect(html).not.toContain("Khó hơn");
  });

  it("passed with no next lesson goes back to the roadmap", () => {
    const html = view({ state: finished(true), nextSlug: null });
    expect(html).toContain("Về Lộ trình");
  });

  it("never shows the old fake XP (right x 10)", () => {
    const html = view({ state: finished(true) });
    expect(html).not.toContain("+10");
    expect(html).not.toContain("XP");
  });
});

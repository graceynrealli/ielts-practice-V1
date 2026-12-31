// @vitest-environment jsdom
import type { CourseDeckSummary } from "@ielts/shared";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CourseHome } from "./course-home";

const loadCourseProgress = vi.fn();
vi.mock("../../lib/course-client", () => ({ loadCourseProgress: () => loadCourseProgress() }));

const deck = (over: Partial<CourseDeckSummary> = {}): CourseDeckSummary => ({
  id: "cefr-a1-basic", level: "A1", title: "Từ vựng cơ bản A1", order: 1, lessonCount: 92, cardCount: 1092, ...over,
});
const done = (lessonId: string) => ({ lessonId, cardsDone: true, passed: [] });

afterEach(() => {
  cleanup();
  loadCourseProgress.mockReset();
});

describe("CourseHome", () => {
  it("shows the hero, the open level with what is learnt, and the levels to come", async () => {
    loadCourseProgress.mockResolvedValue({ status: "ok", data: [done("cefr-a1-basic-1"), done("cefr-a1-basic-2")] });
    render(<CourseHome decks={[deck()]} />);
    expect(screen.getByText("1 cấp đã mở · 1.092 thẻ")).toBeTruthy();
    expect((await screen.findByText("1.092 thẻ · 92 bài · đã học 2%")).closest("a")?.getAttribute("href")).toBe("/course/cefr-a1-basic");
    expect(screen.getAllByText("Sắp có")).toHaveLength(3);
    expect(screen.getByText("Từ vựng cơ bản B2").closest("a")).toBeNull();
  });

  it("shows every deck, also two of one level and a level beyond B2, and no percent without progress", async () => {
    loadCourseProgress.mockResolvedValue({ status: "failed" });
    render(<CourseHome decks={[deck(), deck({ id: "cefr-a1-extra", title: "Thêm A1" }), deck({ id: "c1", level: "C1", title: "Bộ C1" })]} />);
    expect(screen.getByText("Thêm A1").closest("a")).toBeTruthy();
    expect(screen.getByText("Bộ C1").closest("a")).toBeTruthy();
    expect(screen.getByText("2 cấp đã mở · 3.276 thẻ")).toBeTruthy();
    await Promise.resolve();
    expect(screen.queryByText(/đã học/)).toBeNull();
  });
});

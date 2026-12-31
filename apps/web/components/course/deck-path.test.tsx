// @vitest-environment jsdom
import type { CourseDeck } from "@ielts/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CoursePath } from "./course-path";

const loadCourseProgress = vi.fn();
vi.mock("../../lib/course-client", () => ({ loadCourseProgress: () => loadCourseProgress() }));

const deck: CourseDeck = {
  id: "d", level: "A1", title: "Bộ A1", order: 1, lessonCount: 3, cardCount: 36,
  lessons: [1, 2, 3].map((order) => ({ id: `d-${order}`, order, title: `Chủ đề ${order}`, cardCount: 12 })),
};
const done = (lessonId: string) => ({ lessonId, cardsDone: true, passed: [] });

const media = (wide: boolean) => () => ({ matches: wide, addEventListener: () => {}, removeEventListener: () => {} });

beforeEach(() => {
  // jsdom has neither.
  vi.stubGlobal("matchMedia", media(false));
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  loadCourseProgress.mockReset();
  vi.unstubAllGlobals();
});

describe("CoursePath", () => {
  it("marks the current lesson and lets only open lessons be chosen", async () => {
    loadCourseProgress.mockResolvedValue({ status: "ok", data: [done("d-1")] });
    const { container } = render(<CoursePath deck={deck} />);
    await screen.findByRole("button", { name: /Bài 2/ });
    expect(container.querySelector('[data-state="current"]')?.textContent).toContain("Bài 2");
    expect(screen.queryByRole("button", { name: /Bài 3/ })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens the lesson sheet and closes it with Escape, returning focus", async () => {
    loadCourseProgress.mockResolvedValue({ status: "ok", data: [done("d-1")] });
    render(<CoursePath deck={deck} />);
    const node = await screen.findByRole("button", { name: /Bài 2/ });
    node.focus();
    fireEvent.click(node);
    expect(screen.getByRole("dialog", { name: "Bài 2 · Chủ đề 2" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(node);
  });

  it("shows the lesson beside the path on a wide screen", async () => {
    vi.stubGlobal("matchMedia", media(true));
    loadCourseProgress.mockResolvedValue({ status: "ok", data: [done("d-1")] });
    render(<CoursePath deck={deck} />);
    expect(await screen.findByRole("heading", { name: "Bài 2 · Chủ đề 2" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers to load the progress again after a failure", async () => {
    loadCourseProgress.mockResolvedValueOnce({ status: "failed" }).mockResolvedValue({ status: "ok", data: [] });
    render(<CoursePath deck={deck} />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("button", { name: /Bài 1/ })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("asks to sign in instead of retrying once the session is over", async () => {
    loadCourseProgress.mockResolvedValue({ status: "signed-out" });
    render(<CoursePath deck={deck} />);
    expect(await screen.findByText("Đăng nhập để lưu tiến độ và nhận XP.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Thử lại" })).toBeNull();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LessonSummary } from "../../lib/admin-api";
import { LessonList } from "./lesson-list";

const lessons = vi.fn<() => Promise<LessonSummary[]>>();
vi.mock("../../lib/admin-api", () => ({ adminApi: { lessons: () => lessons() } }));
vi.mock("./admin-shell", () => ({ useCan: () => true }));

const lesson = (n: number, over: Partial<LessonSummary> = {}): LessonSummary => ({
  id: `l-${n}`, slug: `l-${n}`, title: `Bài ${n}`, level: "A1", order: n,
  publishedNumber: 1, latestNumber: 1, latestStatus: "published", archived: false, ...over,
});
const MANY = [
  ...Array.from({ length: 28 }, (_, i) => lesson(i + 1)),
  lesson(29, { title: "Mệnh đề quan hệ", level: "B2", latestStatus: "draft" }),
  lesson(30, { title: "Bài cũ", archived: true }),
];

beforeEach(() => {
  window.history.replaceState(null, "", "/admin");
  lessons.mockReset().mockResolvedValue(MANY);
});
afterEach(cleanup);

const open = async () => {
  render(<LessonList />);
  await screen.findByRole("table");
};
const rows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("LessonList", () => {
  it("shows one page at a time", async () => {
    await open();
    expect(rows()).toHaveLength(25);
    fireEvent.click(screen.getByRole("button", { name: "Sau" }));
    expect(rows()).toHaveLength(5);
    expect(screen.getByText("Trang 2/2 · 30 bài")).toBeTruthy();
  });

  it("finds by name and filters by any level and status", async () => {
    await open();
    choose("Trình độ", "B2");
    expect(rows()).toHaveLength(1);
    choose("Trình độ", "");
    choose("Trạng thái", "archived");
    expect(rows().map((r) => r.textContent)).toEqual([expect.stringContaining("Bài cũ")]);
    choose("Trạng thái", "");
    fireEvent.change(screen.getByLabelText("Tìm bài"), { target: { value: "mệnh đề" } });
    expect(rows()).toHaveLength(1);
  });

  it("says nothing matched and offers to clear the filters", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Tìm bài"), { target: { value: "không có đâu" } });
    expect(screen.getByText("Không có bài khớp.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Xoá bộ lọc" }));
    expect(rows()).toHaveLength(25);
  });

  it("ticks the page, then every match on request", async () => {
    await open();
    fireEvent.click(screen.getByRole("checkbox", { name: "Chọn tất cả bài trên trang này" }));
    const chosen = () => screen.getByRole("region", { name: "Bài đã chọn" }).textContent;
    expect(chosen()).toContain("Đã chọn 25 bài");
    fireEvent.click(screen.getByRole("button", { name: "Chọn cả 30 bài khớp" }));
    expect(chosen()).toContain("Đã chọn 30 bài");
  });
});

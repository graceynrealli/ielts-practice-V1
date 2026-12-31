// @vitest-environment jsdom
import type { AdminCourseDeck } from "@ielts/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseList } from "./course-list";

const courseDecks = vi.fn<() => Promise<AdminCourseDeck[]>>();
const moveCourseLesson = vi.fn();
vi.mock("../../lib/admin-api", () => ({ adminApi: { courseDecks: () => courseDecks(), moveCourseLesson: (...args: unknown[]) => moveCourseLesson(...args) }, Conflict: class extends Error {} }));
vi.mock("./admin-shell", () => ({ useCan: () => true }));

const deck = (n: number, level: "A1" | "B1", titles: [string, "draft" | "published"][]): AdminCourseDeck =>
  ({
    id: `d-${n}`, title: `Bộ ${n}`, level, order: n,
    lessons: titles.map(([title, status], i) => ({ id: `d-${n}-${i}`, title, status, cardCount: 3, rowVersion: 1, order: i, live: status === "published" })),
  }) as unknown as AdminCourseDeck;

const DECKS = [
  deck(1, "A1", [["Gia đình", "published"], ["Trường học", "draft"]]),
  deck(2, "B1", [["Môi trường", "published"]]),
  ...Array.from({ length: 10 }, (_, i) => deck(i + 3, "A1", [[`Chủ đề ${i + 3}`, "published"]])),
];

beforeEach(() => {
  window.history.replaceState(null, "", "/admin/course");
  courseDecks.mockReset().mockResolvedValue(DECKS);
});
afterEach(cleanup);

const open = async () => {
  render(<CourseList />);
  await screen.findByRole("heading", { level: 2, name: /Bộ 1 / });
};
const decks = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent?.split(" ·")[0]);
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("CourseList", () => {
  it("shows ten decks a page", async () => {
    await open();
    expect(decks()).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Sau" }));
    expect(decks()).toEqual(["Bộ 11", "Bộ 12"]);
  });

  it("keeps only the matching lessons of a deck", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Tìm bộ hoặc bài"), { target: { value: "trường học" } });
    expect(decks()).toEqual(["Bộ 1"]);
    expect(screen.queryByRole("link", { name: "Gia đình" })).toBeNull();
    expect(screen.getByRole("link", { name: "Trường học" })).toBeTruthy();
  });

  it("keeps a whole deck when its name matches, and filters by level and status", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Tìm bộ hoặc bài"), { target: { value: "bộ 2" } });
    expect(screen.getByRole("link", { name: "Môi trường" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Tìm bộ hoặc bài"), { target: { value: "" } });
    choose("Trình độ", "B1");
    expect(decks()).toEqual(["Bộ 2"]);
    choose("Trình độ", "");
    choose("Trạng thái", "draft");
    expect(decks()).toEqual(["Bộ 1"]);
  });

  it("offers to clear the filters when nothing matches", async () => {
    await open();
    choose("Trạng thái", "hidden");
    expect(screen.getByText("Không có bộ hay bài khớp.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Xoá bộ lọc" }));
    expect(decks()).toHaveLength(10);
  });
});

describe("CourseList publishing a filtered deck", () => {
  it("says the whole deck is published, with the number of drafts, when some lessons are hidden", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Tìm bộ hoặc bài"), { target: { value: "gia đình" } });
    expect(screen.getByRole("button", { name: "Xuất bản cả bộ: 1 bản nháp" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Xuất bản mọi bản nháp" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Tìm bộ hoặc bài"), { target: { value: "" } });
    expect(screen.getByRole("button", { name: "Xuất bản mọi bản nháp" })).toBeTruthy();
  });
});

describe("CourseList review", () => {
  it("sends a draft for review", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Gửi duyệt" }));
    expect(moveCourseLesson).toHaveBeenCalledWith("d-1-1", "submit", 1);
  });
});

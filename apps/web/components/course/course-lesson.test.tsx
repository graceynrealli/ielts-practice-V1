// @vitest-environment jsdom
import type { CourseCard, CourseDeck, CourseLesson } from "@ielts/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseLessonScreen } from "./course-lesson";

let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search) }));
const api = { loadCourseProgress: vi.fn(), saveCourseCards: vi.fn(), saveCourseQuiz: vi.fn() };
vi.mock("../../lib/course-client", () => ({
  loadCourseProgress: () => api.loadCourseProgress(),
  saveCourseCards: (...args: unknown[]) => api.saveCourseCards(...args),
  saveCourseQuiz: (...args: unknown[]) => api.saveCourseQuiz(...args),
}));
vi.mock("../../lib/speak", () => ({ speak: vi.fn() }));
// The header stays across pages, so the streak has to be loaded again after a save.
const refreshActivity = vi.fn();
vi.mock("../../lib/use-activity", () => ({ reportTotalXp: vi.fn(), refreshActivity: () => refreshActivity() }));

const card = (word: string, meaningVi: string): CourseCard => ({ word, pos: "noun", ipa: "kæt", meaningVi, examples: [{ en: `A ${word}.`, vi: meaningVi }] });
const cards = [card("cat", "mèo"), card("dog", "chó"), card("hen", "gà"), card("pig", "lợn")];
const lesson = (order: number, over: CourseCard[] = cards): CourseLesson => ({
  id: `d-${order}`, deckId: "d", deckTitle: "Bộ A1", order, title: "Con vật", version: 1, cards: over,
});
const deck: CourseDeck = {
  id: "d", level: "A1", title: "Bộ A1", order: 1, lessonCount: 2, cardCount: 8,
  lessons: [1, 2].map((order) => ({ id: `d-${order}`, order, title: "Con vật", cardCount: 4 })),
};
const open = (query: string, order = 1, over?: CourseCard[]) => {
  search = query;
  return render(<CourseLessonScreen lesson={lesson(order, over)} deck={deck} />);
};
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const flipAll = () => {
  for (let i = 0; i < cards.length; i += 1) {
    click(/Lật thẻ/);
    if (i < cards.length - 1) click("Sau");
  }
};

/** The side of the card the learner sees; the other one is hidden from everyone. */
const shownFace = (container: HTMLElement) => container.querySelector('.course-face:not([aria-hidden="true"])') as HTMLElement;

beforeEach(() => {
  api.loadCourseProgress.mockResolvedValue({ status: "ok", data: [] });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CourseLessonScreen", () => {
  it("offers the study choices without a mode, also for a quiz that is still locked", async () => {
    open("mode=quiz");
    expect(await screen.findByRole("heading", { name: "Bài 1 · Con vật" })).toBeTruthy();
    expect(screen.getByText("Xem hết thẻ để mở Bài tập")).toBeTruthy();
  });

  it("does not let a locked lesson be studied by its address", async () => {
    open("mode=cards", 2);
    expect(await screen.findByText("Bài này chưa mở")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Về đường học" }).getAttribute("href")).toBe("/course/d");
  });

  it("shows the meaning first when studying in reverse", async () => {
    const { container } = open("mode=cards&dir=reverse");
    expect(await screen.findByText("mèo", { selector: ".course-word" })).toBeTruthy();
    expect(shownFace(container).textContent).not.toContain("cat");
    expect(screen.queryByRole("button", { name: /Nghe/ })).toBeNull();
  });

  it("finishes the lesson once every card is turned, and shows the XP", async () => {
    api.saveCourseCards.mockResolvedValue({ status: "ok", data: { xpAwarded: 10, totalXp: 95 } });
    open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    expect(screen.queryByRole("button", { name: "Hoàn tất bài" })).toBeNull();
    flipAll();
    click("Hoàn tất bài");
    expect(await screen.findByText("+10 XP")).toBeTruthy();
    expect(api.saveCourseCards).toHaveBeenCalledTimes(1);
    expect(refreshActivity).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Về lộ trình" }).getAttribute("href")).toBe("/course/d");
    click("Xem lại thẻ");
    expect(screen.getByText("Đã mở 0/4 thẻ")).toBeTruthy();
  });

  it("keeps the finished screen and offers to save again after a failure", async () => {
    api.saveCourseCards.mockResolvedValueOnce({ status: "failed" }).mockResolvedValue({ status: "ok", data: { xpAwarded: 10, totalXp: 95 } });
    open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    flipAll();
    click("Hoàn tất bài");
    expect(screen.queryByRole("button", { name: "Luyện tập" })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("button", { name: "Luyện tập" })).toBeTruthy();
  });

  it("shows a long note and all examples of a card", async () => {
    const long: CourseCard = { ...card("cat", "mèo"), noteVi: "ghi ".repeat(100).trim(), examples: [1, 2, 3].map((n) => ({ en: `Example ${n}.`, vi: `Ví dụ ${n}.` })) };
    open("mode=cards", 1, [long, ...cards.slice(1)]);
    await screen.findByText("cat", { selector: ".course-word" });
    click(/Lật thẻ/);
    expect(screen.getByText(long.noteVi as string)).toBeTruthy();
    expect(screen.getByText("Example 3.")).toBeTruthy();
  });

  it("starts the quiz at the chosen difficulty", async () => {
    api.loadCourseProgress.mockResolvedValue({ status: "ok", data: [{ lessonId: "d-1", cardsDone: true, passed: [] }] });
    open("mode=quiz");
    expect(await screen.findByRole("heading", { name: "Chọn độ khó" })).toBeTruthy();
    click("Khó");
    click("Bắt đầu bài tập");
    expect(screen.getByText("Khó · 1/4")).toBeTruthy();
  });

  it("says when the progress could not be loaded and loads it again", async () => {
    api.loadCourseProgress
      .mockResolvedValueOnce({ status: "failed" })
      .mockResolvedValue({ status: "ok", data: [{ lessonId: "d-1", cardsDone: true, passed: [] }] });
    open("mode=quiz");
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("heading", { name: "Chọn độ khó" })).toBeTruthy();
  });

  it("does not leave for the path before the cards are saved", async () => {
    api.saveCourseCards.mockReturnValue(new Promise(() => {}));
    open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    flipAll();
    click("Hoàn tất bài");
    expect(screen.queryByRole("link", { name: "Về lộ trình" })).toBeNull();
    expect(screen.getByRole("button", { name: "Về lộ trình" })).toHaveProperty("disabled", true);
  });

  it("turns the card when it is tapped, like the button does", async () => {
    open("mode=cards");
    fireEvent.click(await screen.findByText("cat", { selector: ".course-word" }));
    expect(screen.getByText("mèo", { selector: ".course-word" })).toBeTruthy();
    expect(screen.getByText("Đã mở 1/4 thẻ")).toBeTruthy();
    fireEvent.click(screen.getByText("mèo", { selector: ".course-word" }));
    expect(screen.getByText("cat", { selector: ".course-word" })).toBeTruthy();
  });

  it("does not turn the card when the speaker on it is tapped", async () => {
    open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    click("Nghe từ cat");
    expect(screen.getByText("Đã mở 0/4 thẻ")).toBeTruthy();
  });

  it("does not turn the card while text on it is being selected", async () => {
    open("mode=cards");
    const word = await screen.findByText("cat", { selector: ".course-word" });
    vi.spyOn(window, "getSelection").mockReturnValue({ toString: () => "cat" } as Selection);
    fireEvent.click(word);
    expect(screen.getByText("Đã mở 0/4 thẻ")).toBeTruthy();
    vi.restoreAllMocks();
  });

  it("says that the card itself can be tapped", async () => {
    open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    click("Hướng dẫn");
    expect(screen.getByText("Bấm vào thẻ hoặc nút Lật thẻ để xem nghĩa. Lật hết các thẻ để hoàn tất bài.")).toBeTruthy();
  });

  it("tells a screen reader which language the announced side is in", async () => {
    const { container } = open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    const announced = () => container.querySelector('[aria-live="polite"] span') as HTMLElement;
    expect(announced().textContent).toBe("cat");
    expect(announced().getAttribute("lang")).toBe("en");
    click(/Lật thẻ/);
    expect(announced().textContent).toBe("mèo");
    expect(announced().hasAttribute("lang")).toBe(false);
  });

  it("turns one card with two sides, and shows the next card from the front without turning back", async () => {
    const { container } = open("mode=cards");
    await screen.findByText("cat", { selector: ".course-word" });
    const flip = () => container.querySelector(".course-flip") as HTMLElement;
    const first = flip();
    expect(container.querySelectorAll(".course-face")).toHaveLength(2);
    expect(shownFace(container).textContent).toContain("cat");
    click(/Lật thẻ/);
    expect(flip()).toBe(first);
    expect(first.dataset["flipped"]).toBe("true");
    expect(shownFace(container).textContent).toContain("mèo");
    click("Sau");
    // A new element: the turn back would show the answer of the next card on the way.
    expect(flip()).not.toBe(first);
    expect(flip().dataset["flipped"]).toBe("false");
  });
});

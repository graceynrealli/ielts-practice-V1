// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LessonPanel } from "./lesson-panel";

const lesson = { id: "d-2", order: 2, title: "Con người", cardCount: 12 };
const href = (name: RegExp) => screen.getByRole("link", { name }).getAttribute("href");

afterEach(cleanup);

describe("LessonPanel", () => {
  it("locks the quiz until the cards are done", () => {
    render(<LessonPanel lesson={lesson} deckTitle="Bộ A1" progress={undefined} />);
    expect(screen.getByRole("heading", { name: "Bài 2 · Con người" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Bài tập/ })).toBeNull();
    expect(screen.getByText("Xem hết thẻ để mở Bài tập")).toBeTruthy();
    expect(href(/Học thẻ · 12 thẻ/)).toBe("/course/lessons/d-2?mode=cards");
    expect(screen.getAllByText("Sắp có")).toHaveLength(2);
  });

  it("opens the quiz afterwards and counts the stars", () => {
    render(<LessonPanel lesson={lesson} deckTitle="Bộ A1" progress={{ lessonId: "d-2", cardsDone: true, passed: ["easy"] }} />);
    expect(href(/Bài tập/)).toBe("/course/lessons/d-2?mode=quiz");
    expect(screen.getByText("1/3")).toBeTruthy();
    expect(screen.getByText("2/4")).toBeTruthy();
  });

  it("studies from the meaning when that direction is chosen", () => {
    render(<LessonPanel lesson={lesson} deckTitle="Bộ A1" progress={undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Nghĩa → Từ" }));
    expect(href(/Học thẻ · 12 thẻ/)).toBe("/course/lessons/d-2?mode=cards&dir=reverse");
  });
});

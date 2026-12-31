// @vitest-environment jsdom
import { buildCourseQuiz, correctCourseAnswerText, type CourseCard, type CourseLesson, type CourseQuestion } from "@ielts/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuizScreen } from "./quiz-screen";

const saveCourseQuiz = vi.fn();
const refreshActivity = vi.fn();
vi.mock("../../lib/course-client", () => ({ saveCourseQuiz: (...args: unknown[]) => saveCourseQuiz(...args) }));
vi.mock("../../lib/use-activity", () => ({ reportTotalXp: vi.fn(), refreshActivity: () => refreshActivity() }));

const card = (word: string, meaningVi: string): CourseCard => ({ word, pos: "noun", ipa: "kæt", meaningVi, examples: [{ en: `A ${word}.`, vi: meaningVi }] });
const lesson: CourseLesson = {
  id: "d-1", deckId: "d", deckTitle: "Bộ A1", order: 1, title: "Con vật", version: 1,
  cards: [card("cat", "mèo"), card("dog", "chó"), card("hen", "gà"), card("pig", "lợn")],
};
const SEED = 7;
const questions = buildCourseQuiz(lesson.cards, "easy", SEED);

/** The button of an option, by the text the learner reads. */
const option = (text: string) => screen.getByRole("button", { name: text });
const wrongText = (q: CourseQuestion) =>
  q.kind === "true_false" ? (q.answer ? "Sai" : "Đúng") : q.kind === "choose_meaning" || q.kind === "choose_word" ? (q.options[q.answer === 0 ? 1 : 0] as string) : "";

const answerAll = (right: boolean) => {
  for (const question of questions) {
    fireEvent.click(option(right ? correctCourseAnswerText(question) : wrongText(question)));
    fireEvent.click(screen.getByRole("button", { name: "Tiếp" }));
  }
};
const start = () => render(<QuizScreen lesson={lesson} difficulty="easy" seed={SEED} onAgain={() => {}} />);

beforeEach(() => {
  saveCourseQuiz.mockResolvedValue({ status: "ok", data: { xpAwarded: 10, totalXp: 95, score: 100, right: 4, total: 4, passed: true } });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("QuizScreen", () => {
  it("shows the question number, the progress and whether the answer was right", () => {
    start();
    expect(screen.getByText("Dễ · 1/4")).toBeTruthy();
    fireEvent.click(option(correctCourseAnswerText(questions[0] as CourseQuestion)));
    expect(screen.getByText("Đúng rồi!")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");
  });

  it("shows score and XP after a pass, and reviewing does not save again", async () => {
    start();
    answerAll(true);
    expect(await screen.findByText("+10 XP")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();
    expect(screen.getByText("4/4 câu đúng")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Về lộ trình" }).getAttribute("href")).toBe("/course/d");
    fireEvent.click(screen.getByRole("button", { name: "Xem lại bài làm" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Về kết quả" }));
    expect(screen.getByText("100%")).toBeTruthy();
    expect(saveCourseQuiz).toHaveBeenCalledTimes(1);
  });

  // The header stays across pages, so the streak has to be loaded again after a save.
  it("reloads the header numbers once the result is saved", async () => {
    start();
    answerAll(true);
    await screen.findByText("+10 XP");
    expect(refreshActivity).toHaveBeenCalledTimes(1);
  });

  it("lists what was chosen and the right answer after a fail", async () => {
    saveCourseQuiz.mockResolvedValue({ status: "ok", data: { xpAwarded: 0, totalXp: 85, score: 0, right: 0, total: 4, passed: false } });
    start();
    answerAll(false);
    expect(await screen.findByRole("heading", { name: "Chưa đạt, thử lại nhé" })).toBeTruthy();
    expect(screen.queryByText(/XP/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Xem lại bài làm" }));
    const first = questions[0] as CourseQuestion;
    expect(screen.getByText(`Bạn chọn: ${wrongText(first)} · Đáp án: ${correctCourseAnswerText(first)}`)).toBeTruthy();
  });
});

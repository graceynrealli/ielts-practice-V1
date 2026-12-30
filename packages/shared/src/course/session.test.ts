import { describe, expect, it } from "vitest";
import {
  allCardsOpened, checkAnswer, flipCard, initialCards, initialQuiz, isQuizDone, moveCard, nextQuestion, questionIndex,
} from "./session";

describe("cards session", () => {
  it("counts a card once it was flipped and stays inside the deck", () => {
    let s = flipCard(flipCard(initialCards));
    expect(s.opened).toEqual([0]);
    s = moveCard(s, -1, 2);
    expect(s.index).toBe(0);
    s = moveCard(s, 1, 2);
    expect(s).toMatchObject({ index: 1, flipped: false });
    expect(allCardsOpened(s, 2)).toBe(false);
    expect(allCardsOpened(flipCard(s), 2)).toBe(true);
  });
});

describe("quiz session", () => {
  it("keeps the question on screen until the learner moves on, and takes one answer only", () => {
    let s = checkAnswer(initialQuiz, true);
    expect(questionIndex(s)).toBe(0);
    expect(checkAnswer(s, false)).toBe(s);
    expect(isQuizDone(s, 1)).toBe(false);
    s = nextQuestion(s);
    expect(questionIndex(s)).toBe(1);
    expect(isQuizDone(s, 1)).toBe(true);
  });
});

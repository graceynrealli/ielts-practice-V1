import type { CourseAnswer } from "./schema";

/** The state of one study session, shared by web and app. */

export type CardsSession = { index: number; flipped: boolean; opened: readonly number[] };
export const initialCards: CardsSession = { index: 0, flipped: false, opened: [] };

/** A card counts as opened once its back has been seen. */
export const flipCard = (s: CardsSession): CardsSession => ({
  index: s.index,
  flipped: !s.flipped,
  opened: s.opened.includes(s.index) ? s.opened : [...s.opened, s.index],
});

export const moveCard = (s: CardsSession, step: 1 | -1, total: number): CardsSession => {
  const index = Math.min(Math.max(s.index + step, 0), total - 1);
  return index === s.index ? s : { ...s, index, flipped: false };
};

export const allCardsOpened = (s: CardsSession, total: number): boolean => s.opened.length >= total;

/** `checked`: the last answer is on screen with its feedback. */
export type QuizSession = { answers: readonly CourseAnswer[]; checked: boolean };
export const initialQuiz: QuizSession = { answers: [], checked: false };

export const questionIndex = (s: QuizSession): number => s.answers.length - (s.checked ? 1 : 0);

export const checkAnswer = (s: QuizSession, answer: CourseAnswer): QuizSession =>
  s.checked ? s : { answers: [...s.answers, answer], checked: true };

export const nextQuestion = (s: QuizSession): QuizSession => (s.checked ? { ...s, checked: false } : s);

export const isQuizDone = (s: QuizSession, total: number): boolean => !s.checked && s.answers.length >= total;

export const newQuizSeed = (random: () => number = Math.random): number => Math.floor(random() * 0xffffffff);

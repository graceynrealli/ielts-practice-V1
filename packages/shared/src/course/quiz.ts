import type { Difficulty } from "../difficulty";
import { isTextAnswerCorrect } from "../grading";
import { createRng, shuffle, type Rng } from "../games/core/rng";
import type { CourseAnswer, CourseCard } from "./schema";

/** Questions are built from the cards, so the server can rebuild them from the seed and grade by itself. */

export const COURSE_PASS_PERCENT = 80;
const OPTION_COUNT = 4;

export type CourseQuestion =
  | { kind: "true_false"; word: string; shownMeaning: string; answer: boolean }
  | { kind: "choose_meaning"; word: string; options: string[]; answer: number }
  | { kind: "choose_word"; meaningVi: string; options: string[]; answer: number }
  | { kind: "type_word"; meaningVi: string; ipa: string; answers: string[] };

type Kind = CourseQuestion["kind"];

const KINDS: Record<Difficulty, readonly Kind[]> = {
  easy: ["true_false", "choose_meaning"],
  medium: ["choose_meaning", "choose_word"],
  hard: ["choose_word", "type_word", "type_word"],
};

/** Up to three other values of `pick`, never equal to the right one. */
const distractors = (cards: readonly CourseCard[], right: string, pick: (c: CourseCard) => string, rng: Rng): string[] => {
  const others = [...new Set(cards.map(pick))].filter((value) => value !== right);
  return shuffle(others, rng).slice(0, OPTION_COUNT - 1);
};

const build = (kind: Kind, card: CourseCard, cards: readonly CourseCard[], rng: Rng): CourseQuestion => {
  const sameMeaning = cards.filter((c) => c.meaningVi === card.meaningVi).map((c) => c.word);
  // Another meaning of the same spelling ("book") would also be right, so it is never offered as a wrong one.
  const otherWords = cards.filter((c) => c.word.toLowerCase() !== card.word.toLowerCase());
  switch (kind) {
    case "true_false": {
      const wrong = distractors(otherWords, card.meaningVi, (c) => c.meaningVi, rng)[0];
      const truthful = rng() < 0.5 || wrong === undefined;
      return { kind, word: card.word, shownMeaning: truthful ? card.meaningVi : wrong, answer: truthful };
    }
    case "choose_meaning": {
      const options = shuffle([card.meaningVi, ...distractors(otherWords, card.meaningVi, (c) => c.meaningVi, rng)], rng);
      return { kind, word: card.word, options, answer: options.indexOf(card.meaningVi) };
    }
    case "choose_word": {
      // A word with the same meaning would be a second right answer, so it is not offered.
      const pool = cards.filter((c) => !sameMeaning.includes(c.word));
      const options = shuffle([card.word, ...distractors(pool, card.word, (c) => c.word, rng)], rng);
      return { kind, meaningVi: card.meaningVi, options, answer: options.indexOf(card.word) };
    }
    case "type_word":
      return { kind, meaningVi: card.meaningVi, ipa: card.ipa, answers: sameMeaning };
  }
};

/** One question per card, in a shuffled order. The same cards, difficulty and seed give the same quiz. */
export const buildCourseQuiz = (cards: readonly CourseCard[], difficulty: Difficulty, seed: number): CourseQuestion[] => {
  const rng = createRng(seed);
  const kinds = KINDS[difficulty];
  return shuffle(cards, rng).map((card, index) => build(kinds[index % kinds.length] as Kind, card, cards, rng));
};

export const isCourseAnswerRight = (question: CourseQuestion, answer: CourseAnswer): boolean => {
  if (question.kind === "type_word") return typeof answer === "string" && isTextAnswerCorrect(answer, question.answers);
  return answer === question.answer;
};

export const gradeCourseQuiz = (questions: readonly CourseQuestion[], answers: readonly CourseAnswer[]) => {
  const total = questions.length;
  const right = questions.filter((question, i) => isCourseAnswerRight(question, answers[i] ?? null)).length;
  const score = total === 0 ? 0 : Math.round((right / total) * 100);
  // Compared without rounding, so 79.6% does not pass as 80.
  return { right, total, score, passed: total > 0 && right * 100 >= total * COURSE_PASS_PERCENT };
};

export const correctCourseAnswerText = (question: CourseQuestion): string => {
  switch (question.kind) {
    case "true_false":
      return question.answer ? "Đúng" : "Sai";
    case "choose_meaning":
    case "choose_word":
      return question.options[question.answer] ?? "";
    case "type_word":
      return question.answers.join(" / ");
  }
};

/** What the learner chose or typed, as shown when reviewing. */
export const courseAnswerText = (question: CourseQuestion, answer: CourseAnswer): string => {
  if (question.kind === "type_word") return typeof answer === "string" && answer.trim() ? answer : "Chưa trả lời";
  if (question.kind === "true_false") return typeof answer === "boolean" ? (answer ? "Đúng" : "Sai") : "Chưa trả lời";
  return (typeof answer === "number" ? question.options[answer] : undefined) ?? "Chưa trả lời";
};

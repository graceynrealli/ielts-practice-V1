import { describe, expect, it } from "vitest";
import {
  buildCourseQuiz, correctCourseAnswerText, courseAnswerText, courseStars, deckPercentDone, gradeCourseQuiz, openCourseLessons, parseCourseFile,
  type CourseAnswer, type CourseCard, type CourseQuestion,
} from ".";

const card = (word: string, meaningVi: string): CourseCard => ({
  word, pos: "noun", ipa: "kæt", meaningVi, examples: [{ en: `A ${word}.`, vi: meaningVi }],
});
const cards = [card("cat", "mèo"), card("dog", "chó"), card("hen", "gà"), card("pig", "lợn"), card("cow", "bò")];
const rightAnswer = (q: CourseQuestion): CourseAnswer => (q.kind === "type_word" ? (q.answers[0] ?? "") : q.answer);

describe("buildCourseQuiz", () => {
  it("asks one question per card and rebuilds the same quiz from the seed", () => {
    const quiz = buildCourseQuiz(cards, "medium", 7);
    expect(quiz).toHaveLength(cards.length);
    expect(buildCourseQuiz(cards, "medium", 7)).toEqual(quiz);
  });

  it("offers each option once and marks the right one", () => {
    for (let seed = 0; seed < 30; seed += 1) {
      for (const q of buildCourseQuiz(cards, "medium", seed)) {
        if (q.kind !== "choose_meaning" && q.kind !== "choose_word") throw new Error("unexpected kind");
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.answer).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("accepts any word with the same meaning when typing, and never offers it as a wrong option", () => {
    const twins = [...cards, card("hog", "lợn")];
    for (let seed = 0; seed < 30; seed += 1) {
      for (const q of buildCourseQuiz(twins, "hard", seed)) {
        if (q.kind === "type_word" && q.meaningVi === "lợn") expect(q.answers).toEqual(expect.arrayContaining(["pig", "hog"]));
        if (q.kind === "choose_word" && q.meaningVi === "lợn") {
          expect(q.options.filter((o) => o === "pig" || o === "hog")).toHaveLength(1);
        }
      }
    }
  });
});

describe("a word with two meanings", () => {
  it("never offers its other meaning as a wrong one", () => {
    const books = [...cards, card("book", "quyển sách"), { ...card("book", "đặt chỗ"), pos: "verb" as const }];
    for (let seed = 0; seed < 50; seed += 1) {
      for (const q of buildCourseQuiz(books, "easy", seed)) {
        const offered = q.kind === "choose_meaning" ? q.options : q.kind === "true_false" ? [q.shownMeaning] : [];
        if ("word" in q && q.word === "book") expect(offered.includes("quyển sách") && offered.includes("đặt chỗ")).toBe(false);
        if (q.kind === "true_false" && q.word === "book" && !q.answer) expect(["quyển sách", "đặt chỗ"]).not.toContain(q.shownMeaning);
      }
    }
  });
});

describe("gradeCourseQuiz", () => {
  const quiz = buildCourseQuiz(cards, "easy", 3);

  it("passes at 80% and fails below", () => {
    const answers = quiz.map(rightAnswer);
    expect(gradeCourseQuiz(quiz, answers)).toEqual({ right: 5, total: 5, score: 100, passed: true });
    expect(gradeCourseQuiz(quiz, [null, ...answers.slice(1)]).passed).toBe(true);
    expect(gradeCourseQuiz(quiz, [null, null, ...answers.slice(2)]).passed).toBe(false);
  });

  it("describes the right answer", () => {
    for (const q of quiz) expect(correctCourseAnswerText(q)).not.toBe("");
  });
});

describe("parseCourseFile", () => {
  const file = { deck: { id: "cefr-a1", level: "A1", title: "A1", order: 1 }, lessons: [{ order: 1, title: "Bài 1", cards }] };

  it("accepts a valid file", () => {
    expect(parseCourseFile(file)).toHaveProperty("file.lessons.0.cards.length", 5);
  });

  it("reports the place of every problem", () => {
    const bad = {
      ...file,
      lessons: [
        { order: 1, title: "Bài 1", cards: [{ ...cards[0], ipa: "/kæt/" }, ...cards.slice(1)] },
        { order: 1, title: "Bài 2", cards: cards.slice(0, 2) },
      ],
    };
    const result = parseCourseFile(bad);
    if (!("errors" in result)) throw new Error("expected errors");
    expect(result.errors.map((e) => e.path)).toEqual(["lessons.0.cards.0.ipa", "lessons.1.order", "lessons.1.cards"]);
  });
});

describe("course progress", () => {
  const lessons = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("opens the next lesson once the cards are done", () => {
    expect([...openCourseLessons(lessons, [])]).toEqual(["a"]);
    expect([...openCourseLessons(lessons, [{ lessonId: "a", cardsDone: true, passed: [] }])]).toEqual(["a", "b"]);
  });

  it("counts one star for the cards and one per passed difficulty", () => {
    expect(courseStars(undefined)).toBe(0);
    expect(courseStars({ lessonId: "a", cardsDone: true, passed: ["easy", "hard"] })).toBe(3);
  });
});

describe("deckPercentDone", () => {
  const deck = { id: "cefr-a1-basic", lessonCount: 92 };
  const done = (lessonId: string, cardsDone = true) => ({ lessonId, cardsDone, passed: [] });

  it("is the share of the deck's lessons whose cards are done", () => {
    expect(deckPercentDone(deck, [done("cefr-a1-basic-1"), done("cefr-a1-basic-2")])).toBe(2);
  });

  it("ignores other decks, unfinished lessons and a deck without lessons", () => {
    expect(deckPercentDone(deck, [done("cefr-a1-basic-extra-1"), done("cefr-a1-basic-3", false)])).toBe(0);
    expect(deckPercentDone({ id: "x", lessonCount: 0 }, [done("x-1")])).toBe(0);
  });
});

describe("courseAnswerText", () => {
  const choose: CourseQuestion = { kind: "choose_meaning", word: "cat", options: ["mèo", "chó"], answer: 0 };
  const yesNo: CourseQuestion = { kind: "true_false", word: "cat", shownMeaning: "mèo", answer: true };
  const typed: CourseQuestion = { kind: "type_word", meaningVi: "mèo", ipa: "kæt", answers: ["cat"] };

  it("says what the learner chose or typed", () => {
    expect(courseAnswerText(yesNo, false)).toBe("Sai");
    expect(courseAnswerText(choose, 1)).toBe("chó");
    expect(courseAnswerText(typed, "cot")).toBe("cot");
    expect(courseAnswerText(choose, null)).toBe("Chưa trả lời");
  });
});

describe("size of one course file", () => {
  const file = (count: number) => ({
    deck: { id: "d", level: "A1", title: "Bộ", order: 1 },
    lessons: Array.from({ length: count }, (_, i) => ({ order: i + 1, title: "Bài", cards: cards.slice(0, 4) })),
  });

  it("takes a deck of 200 lessons, so a deck that grew by hand can still be imported again", () => {
    expect("file" in parseCourseFile(file(200))).toBe(true);
    expect("errors" in parseCourseFile(file(201))).toBe(true);
  });
});

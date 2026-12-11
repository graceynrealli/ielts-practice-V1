import { describe, expect, it } from "vitest";
import { isTextAnswerCorrect, normalizeAnswer } from "./grading";

describe("grading", () => {
  it("normalizes case, punctuation and curly apostrophes", () => {
    expect(normalizeAnswer("  Nam’s   Bike! ")).toBe("nam's bike");
  });
  it("accepts any listed answer", () => {
    expect(isTextAnswerCorrect("This book is mine.", ["this book is mine"])).toBe(true);
  });
  it("rejects wrong and empty answers", () => {
    expect(isTextAnswerCorrect("this book is my", ["this book is mine"])).toBe(false);
    expect(isTextAnswerCorrect("  ", ["x"])).toBe(false);
  });
});

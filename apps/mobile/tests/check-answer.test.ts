import { checkTypedAnswer } from "../lib/check-answer";

describe("checkTypedAnswer (uses @ielts/shared)", () => {
  it("accepts a correct answer ignoring case and final period", () => {
    expect(checkTypedAnswer("This book is mine.", ["this book is mine"])).toBe(true);
  });
  it("rejects a wrong answer", () => {
    expect(checkTypedAnswer("this book is my", ["this book is mine"])).toBe(false);
  });
});

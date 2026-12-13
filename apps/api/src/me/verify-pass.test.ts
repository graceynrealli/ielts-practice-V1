import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { lessonSchema } from "@ielts/shared";
import { correctAnswers, fixtureLesson } from "../test-support/lesson-fixture";
import { verifiedPass } from "./verify-pass";

const real = lessonSchema.parse(JSON.parse(readFileSync(join(__dirname, "../../../../content/lessons/a1-05-so-huu.json"), "utf8")));
const demo = fixtureLesson();

describe("verifiedPass", () => {
  it("passes when every graded item is right, for every exercise type of a real lesson", () => {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      expect(verifiedPass(real, difficulty, correctAnswers(real, difficulty))).toBe(true);
    }
  });

  it("fails when one item is wrong, missing, malformed or timed out", () => {
    const answers = correctAnswers(real, "easy");
    expect(verifiedPass(real, "easy", { ...answers, "0:0": { value: 99, correct: true } })).toBe(false);
    const missing = Object.fromEntries(Object.entries(answers).filter(([key]) => key !== "0:3"));
    expect(verifiedPass(real, "easy", missing)).toBe(false);
    expect(verifiedPass(real, "easy", { ...answers, "0:0": { value: "", correct: false } })).toBe(false);
    expect(verifiedPass(real, "easy", { ...answers, "0:0": "garbage" })).toBe(false);
    expect(verifiedPass(real, "easy", {})).toBe(false);
  });

  it("ignores the client's own `correct` flag", () => {
    const wrong = Object.fromEntries(Object.entries(correctAnswers(real, "medium")).map(([k, v]) => [k, { ...v, value: "zzz", correct: true }]));
    expect(verifiedPass(real, "medium", wrong)).toBe(false);
  });

  it("only reads keys of the asked difficulty, using indexes of the whole lesson", () => {
    expect(verifiedPass(real, "hard", correctAnswers(real, "easy"))).toBe(false);
    expect(Object.keys(correctAnswers(real, "hard"))[0]).toMatch(/^[4-9]:/);
  });

  it("accepts a self-marked translate item, which the server cannot judge", () => {
    const answers = correctAnswers(real, "hard");
    const isTranslate = (key: string): boolean => real.exercises[Number(key.split(":")[0])]?.type === "translate";
    const translateKeys = Object.keys(answers).filter(isTranslate);
    expect(translateKeys.length).toBeGreaterThan(0);
    const withTranslate = (extra: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, isTranslate(k) ? { ...v, value: "not the answer", ...extra } : v]));
    expect(verifiedPass(real, "hard", withTranslate({ selfMarked: true }))).toBe(true);
    expect(verifiedPass(real, "hard", withTranslate({}))).toBe(false);
  });

  it("returns null for a difficulty with only open items (nothing to verify)", () => {
    expect(verifiedPass(demo, "medium", {})).toBeNull();
    expect(verifiedPass(demo, "easy", correctAnswers(demo, "easy"))).toBe(true);
  });
});

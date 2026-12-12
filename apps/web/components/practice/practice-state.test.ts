import type { Exercise } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import {
  advance, check, correctAnswerText, initialState, levelTally, nextLevel, skip, splitWords, responseText,
} from "./practice-state";

const exercises: Exercise[] = [
  {
    type: "choice", title: "A", instruction: "i",
    items: [
      { prompt: "p1", options: ["a", "b"], answer: 1, explanation: "e1" },
      { prompt: "p2", options: ["a", "b"], answer: 0, explanation: "e2" },
    ],
  },
  {
    type: "tap", title: "B", instruction: "i",
    items: [{ sentence: "She runs fast.", answerIndex: 1, explanation: "e3" }],
  },
];

describe("practice-state", () => {
  it("splits words on whitespace like the lesson schema", () => {
    expect(splitWords("  She  runs fast. ")).toEqual(["She", "runs", "fast."]);
  });

  it("grades, advances through a level, then the next level, then finishes", () => {
    let s = check(initialState(), exercises, { type: "choice", index: 1 });
    expect(s.phase).toBe("checked");
    expect(s.results[0]?.correct).toBe(true);
    s = advance(s, exercises);
    expect(s).toMatchObject({ levelIndex: 0, itemIndex: 1, phase: "answering" });
    s = advance(check(s, exercises, { type: "choice", index: 1 }), exercises);
    expect(s.phase).toBe("level-done");
    expect(levelTally(s, 0)).toEqual({ right: 1, total: 2 });
    s = nextLevel(s, exercises);
    expect(s).toMatchObject({ levelIndex: 1, itemIndex: 0, phase: "answering" });
    s = advance(check(s, exercises, { type: "tap", wordIndex: 1 }), exercises);
    expect(s.phase).toBe("level-done");
    expect(nextLevel(s, exercises).phase).toBe("finished");
  });

  it("cannot check twice or advance before checking", () => {
    const s = check(initialState(), exercises, { type: "choice", index: 0 });
    expect(check(s, exercises, { type: "choice", index: 1 })).toBe(s);
    expect(advance(initialState(), exercises).phase).toBe("answering");
  });

  it("skip moves on without recording a result", () => {
    const s = skip(initialState(), exercises);
    expect(s.results).toHaveLength(0);
    expect(s).toMatchObject({ itemIndex: 1, phase: "answering" });
  });

  it("shows the correct and chosen answers as text", () => {
    expect(correctAnswerText(exercises[0]!, 0)).toBe("b");
    expect(correctAnswerText(exercises[1]!, 0)).toBe("runs");
    expect(responseText(exercises[1]!, 0, { type: "tap", wordIndex: 2 })).toBe("fast.");
  });
});

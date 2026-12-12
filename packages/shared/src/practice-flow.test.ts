import type { Exercise } from "./lesson";
import { describe, expect, it } from "vitest";
import {
  advance, check, correctAnswerText, initialState, levelTally, nextLessonSlug, nextLevel, responseText, selfMark,
  skip, splitWords, startRetry, timeUp, wrongResults,
} from "./practice-flow";

const exercises: Exercise[] = [
  {
    type: "choice", difficulty: "easy", title: "A", instruction: "i",
    items: [
      { prompt: "p1", options: ["a", "b"], answer: 1, explanation: "e1" },
      { prompt: "p2", options: ["a", "b"], answer: 0, explanation: "e2" },
    ],
  },
  {
    type: "tap", difficulty: "easy", title: "B", instruction: "i",
    items: [{ sentence: "She runs fast.", answerIndex: 1, explanation: "e3" }],
  },
];

describe("practice-flow", () => {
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

  it("skips levels without items", () => {
    const withEmpty: Exercise[] = [
      { type: "open", difficulty: "easy", title: "E", instruction: "i", items: [] } as unknown as Exercise,
      exercises[0]!,
      { type: "open", difficulty: "easy", title: "E2", instruction: "i", items: [] } as unknown as Exercise,
    ];
    const s = initialState(withEmpty);
    expect(s).toMatchObject({ levelIndex: 1, phase: "answering" });
    const done = advance(check(advance(check(s, withEmpty, { type: "choice", index: 1 }), withEmpty), withEmpty, { type: "choice", index: 0 }), withEmpty);
    expect(done.phase).toBe("level-done");
    expect(nextLevel(done, withEmpty).phase).toBe("finished");
    expect(initialState([withEmpty[0]!]).phase).toBe("finished");
  });

  it("retries only the wrong items and keeps the first run intact", () => {
    let s = advance(check(initialState(exercises), exercises, { type: "choice", index: 0 }), exercises); // wrong
    s = advance(check(s, exercises, { type: "choice", index: 0 }), exercises); // right
    s = nextLevel(s, exercises);
    s = advance(check(s, exercises, { type: "tap", wordIndex: 0 }), exercises); // wrong
    s = nextLevel(s, exercises);
    expect(s.phase).toBe("finished");
    expect(wrongResults(s).map((r) => [r.levelIndex, r.itemIndex])).toEqual([[0, 0], [1, 0]]);

    let r = startRetry(s);
    expect(r).toMatchObject({ mode: "retry", levelIndex: 0, itemIndex: 0, phase: "answering", cursor: 0 });
    expect(r.results).toHaveLength(0);
    expect(s.results).toHaveLength(3);
    r = advance(check(r, exercises, { type: "choice", index: 1 }), exercises);
    expect(r).toMatchObject({ levelIndex: 1, itemIndex: 0, cursor: 1, phase: "answering" });
    r = advance(check(r, exercises, { type: "tap", wordIndex: 0 }), exercises);
    expect(r.phase).toBe("finished");
    expect(wrongResults(r)).toHaveLength(1);
    expect(startRetry(r)).toMatchObject({ mode: "retry", queue: [{ levelIndex: 1, itemIndex: 0 }] });
  });

  it("does not start a retry when nothing was wrong", () => {
    const s = check(initialState(exercises), exercises, { type: "choice", index: 1 });
    expect(startRetry(s)).toBe(s);
  });

  it("skip in retry mode follows the queue", () => {
    let s = advance(check(initialState(exercises), exercises, { type: "choice", index: 0 }), exercises);
    s = advance(check(s, exercises, { type: "choice", index: 1 }), exercises);
    s = nextLevel(s, exercises);
    s = advance(check(s, exercises, { type: "tap", wordIndex: 0 }), exercises);
    s = nextLevel(s, exercises);
    const r = skip(startRetry(s), exercises);
    expect(r).toMatchObject({ levelIndex: 0, itemIndex: 1, cursor: 1, phase: "answering" });
  });

  it("translate: self-marking right turns a wrong result into correct, wrong keeps it", () => {
    const tr: Exercise[] = [{
      type: "translate", difficulty: "easy", title: "T", instruction: "i",
      items: [{ prompt: "p", answers: ["I am a student"], modelAnswer: "I am a student." }],
    }];
    const wrong = check(initialState(tr), tr, { type: "translate", text: "me student" });
    expect(wrong.results[0]?.correct).toBe(false);
    expect(selfMark(wrong, tr, false)).toBe(wrong);
    const marked = selfMark(wrong, tr, true);
    expect(marked.results[0]).toMatchObject({ correct: true, selfMarked: true });
    expect(marked.results).toHaveLength(1);
  });

  it("fix and open texts", () => {
    const fx: Exercise[] = [
      { type: "fix", difficulty: "easy", title: "F", instruction: "i", items: [{ sentence: "She go home.", wrongIndex: 1, correction: "goes", explanation: "e" }] },
      { type: "open", difficulty: "easy", title: "O", instruction: "i", items: [{ prompt: "p", rubric: "r", sample: "s" }] },
    ];
    expect(correctAnswerText(fx[0]!, 0)).toBe("go → goes");
    expect(responseText(fx[0]!, 0, { type: "fix", wordIndex: 1, text: "went" })).toBe("go → went");
    const s = check(initialState(fx), fx, { type: "fix", wordIndex: 1, text: "goes" });
    expect(s.results[0]?.correct).toBe(true);
    const o = check({ ...initialState(fx), levelIndex: 1 }, fx, { type: "open", text: "hi" });
    expect(o.results[0]?.correct).toBeNull();
    expect(wrongResults(o)).toHaveLength(0);
  });

  it("finds the next lesson in roadmap order", () => {
    const roadmap = {
      track: "grammar" as const,
      levels: [
        { level: "A1" as const, lessons: [{ id: "a", slug: "a", title: "A", order: 1 }] },
        { level: "A2" as const, lessons: [{ id: "b", slug: "b-slug", title: "B", order: 1 }] },
      ],
    };
    expect(nextLessonSlug(roadmap, "a")).toBe("b-slug");
    expect(nextLessonSlug(roadmap, "b")).toBeNull();
    expect(nextLessonSlug(roadmap, "zzz")).toBeNull();
  });
});

describe("timeUp", () => {
  it("marks the current item wrong and moves to checked", () => {
    const next = timeUp(initialState(exercises), exercises, { type: "choice", index: 1 });
    expect(next.phase).toBe("checked");
    expect(next.results[0]).toMatchObject({ correct: false, timedOut: true, levelIndex: 0, itemIndex: 0 });
  });

  it("does nothing once the item is checked, and a timed-out translate cannot be self-marked", () => {
    const checked = timeUp(initialState(exercises), exercises);
    expect(timeUp(checked, exercises)).toBe(checked);
    const tr: Exercise[] = [{ type: "translate", difficulty: "easy", title: "T", instruction: "i", items: [{ prompt: "p", answers: ["a"], modelAnswer: "a" }] }];
    const t = timeUp(initialState(tr), tr);
    expect(selfMark(t, tr, true)).toBe(t);
  });

  it("is a no-op for open items", () => {
    const op: Exercise[] = [{ type: "open", difficulty: "easy", title: "O", instruction: "i", items: [{ prompt: "p", rubric: "r" }] }];
    const s = initialState(op);
    expect(timeUp(s, op)).toBe(s);
  });
});

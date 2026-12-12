import { describe, expect, it } from "vitest";
import { GUEST_KEY, MAX_GUEST_ATTEMPTS, guestMarkStarted, guestRecordResult, guestXpTotal, readGuest } from "./local-store";
import { createMemoryStorage } from "./memory-storage";

const T1 = new Date("2026-01-01T00:00:00Z");
const T2 = new Date("2026-01-02T00:00:00Z");
const full = (score: number, id: string) => ({
  lessonId: "l1", clientAttemptId: id, score, answers: {}, completion: { status: "completed" as const, score },
});

describe("local-store", () => {
  it("reads an empty snapshot when nothing is stored or the data is damaged", () => {
    const s = createMemoryStorage();
    expect(readGuest(s)).toEqual({ progress: [], attempts: [], levels: [] });
    s.setItem(GUEST_KEY, "{not json");
    expect(readGuest(s)).toEqual({ progress: [], attempts: [], levels: [] });
    s.setItem(GUEST_KEY, JSON.stringify({ progress: [{ bad: 1 }], attempts: "x" }));
    expect(readGuest(s)).toEqual({ progress: [], attempts: [], levels: [] });
  });

  it("AC13: marks in_progress, and never lowers a completed lesson", () => {
    const s = createMemoryStorage();
    guestMarkStarted(s, "l1", T1);
    expect(readGuest(s).progress[0]).toMatchObject({ lessonId: "l1", status: "in_progress", score: null });
    guestRecordResult(s, full(80, "a"), T1);
    guestMarkStarted(s, "l1", T2);
    expect(readGuest(s).progress[0]).toMatchObject({ status: "completed", score: 80 });
  });

  it("AC15: keeps the result after a reload and the best score", () => {
    const s = createMemoryStorage();
    guestRecordResult(s, full(80, "a"), T1);
    guestRecordResult(s, full(50, "b"), T2);
    const snap = readGuest(s);
    expect(snap.progress).toHaveLength(1);
    expect(snap.progress[0]).toMatchObject({ status: "completed", score: 80 });
    expect(snap.attempts.map((a) => a.clientAttemptId)).toEqual(["a", "b"]);
  });

  it("stores the same clientAttemptId once", () => {
    const s = createMemoryStorage();
    guestRecordResult(s, full(80, "a"), T1);
    guestRecordResult(s, full(80, "a"), T2);
    expect(readGuest(s).attempts).toHaveLength(1);
  });

  it("a retry adds an attempt but does not touch progress", () => {
    const s = createMemoryStorage();
    guestRecordResult(s, full(60, "a"), T1);
    guestRecordResult(s, { lessonId: "l1", clientAttemptId: "r", score: 100, answers: {}, completion: null }, T2);
    const snap = readGuest(s);
    expect(snap.progress[0]).toMatchObject({ score: 60 });
    expect(snap.attempts).toHaveLength(2);
  });

  it("caps the number of attempts, dropping the oldest", () => {
    const s = createMemoryStorage();
    for (let i = 0; i < MAX_GUEST_ATTEMPTS + 5; i += 1) guestRecordResult(s, full(10, `id${i}`), T1);
    const { attempts } = readGuest(s);
    expect(attempts).toHaveLength(MAX_GUEST_ATTEMPTS);
    expect(attempts[0]?.clientAttemptId).toBe("id5");
  });

  it("reports saved=false when storage refuses the write", () => {
    const s = createMemoryStorage();
    s.setItem = () => { throw new Error("quota"); };
    expect(guestRecordResult(s, full(80, "a"), T1).saved).toBe(false);
  });
});

const CONFIG = { easy: 10, medium: 20, hard: 30 };
const level = (id: string, difficulty: "easy" | "medium" | "hard", passed: boolean, extra: object = {}) => ({
  lessonId: "l1", clientAttemptId: id, score: passed ? 100 : 40, answers: {},
  completion: passed ? { status: "completed" as const, score: 100 } : null,
  difficulty, mode: "full" as const, passed, xpConfig: CONFIG, ...extra,
});

describe("guest levels and XP (AC14, AC17, AC45)", () => {
  it("awards XP once per lesson and level, and the retry or a repeat gives 0", () => {
    const s = createMemoryStorage();
    expect(guestRecordResult(s, level("a", "easy", true), T1)).toMatchObject({ xpAwarded: 10, firstPass: true, totalXp: 10 });
    expect(guestRecordResult(s, level("b", "easy", true), T1)).toMatchObject({ xpAwarded: 0, firstPass: false, totalXp: 10 });
    expect(guestRecordResult(s, level("c", "medium", true, { mode: "retry" }), T1)).toMatchObject({ xpAwarded: 0, totalXp: 10 });
    expect(guestRecordResult(s, level("d", "hard", true), T1)).toMatchObject({ xpAwarded: 30, totalXp: 40 });
    expect(guestXpTotal(s)).toBe(40);
  });

  it("a failed full run is attempted, awards nothing and is kept per level on the progress entry", () => {
    const s = createMemoryStorage();
    expect(guestRecordResult(s, level("a", "medium", false), T1).xpAwarded).toBe(0);
    const entry = readGuest(s).progress[0];
    expect(entry).toMatchObject({ lessonId: "l1", status: "in_progress", highestDifficulty: null });
    expect(entry?.levels).toEqual([{ difficulty: "medium", status: "attempted", bestScore: 40 }]);
    guestRecordResult(s, level("b", "medium", true), T1);
    expect(readGuest(s).progress[0]).toMatchObject({
      status: "completed", highestDifficulty: "medium", levels: [{ difficulty: "medium", status: "passed", bestScore: 100 }],
    });
  });

  it("the highest difficulty only goes up and a config of 0 still counts as passed", () => {
    const s = createMemoryStorage();
    guestRecordResult(s, level("a", "hard", true), T1);
    guestRecordResult(s, level("b", "easy", true, { xpConfig: { easy: 0, medium: 0, hard: 0 } }), T1);
    const entry = readGuest(s).progress[0];
    expect(entry?.highestDifficulty).toBe("hard");
    expect(entry?.levels?.map((l) => l.difficulty)).toEqual(["easy", "hard"]);
    expect(guestXpTotal(s)).toBe(30);
    expect(guestRecordResult(s, level("c", "easy", true), T1).xpAwarded).toBe(0);
  });

  it("the same clientAttemptId never awards twice", () => {
    const s = createMemoryStorage();
    guestRecordResult(s, level("a", "easy", true), T1);
    expect(guestRecordResult(s, level("a", "easy", true), T1)).toMatchObject({ xpAwarded: 0, totalXp: 10 });
    expect(readGuest(s).attempts).toHaveLength(1);
  });

  it("stores difficulty and the XP shown on the attempt", () => {
    const s = createMemoryStorage();
    guestRecordResult(s, level("a", "easy", true), T1);
    expect(readGuest(s).attempts[0]).toMatchObject({ difficulty: "easy", mode: "full", passed: true, xpAwarded: 10 });
  });

  it("reads old data without levels, and ignores damaged level entries", () => {
    const s = createMemoryStorage();
    s.setItem(GUEST_KEY, JSON.stringify({
      progress: [{ lessonId: "l1", status: "completed", score: 90, updatedAt: "2026-01-01T00:00:00Z" }],
      attempts: [{ clientAttemptId: "x", lessonId: "l1", score: 90, answers: {}, createdAt: "2026-01-01T00:00:00Z" }],
    }));
    const old = readGuest(s);
    expect(old.levels).toEqual([]);
    expect(old.progress[0]).toMatchObject({ status: "completed", score: 90 });
    expect(old.progress[0]?.levels).toBeUndefined();
    expect(guestXpTotal(s)).toBe(0);
    s.setItem(GUEST_KEY, JSON.stringify({ progress: [], attempts: [], levels: [{ lessonId: "l1" }, "x"] }));
    expect(readGuest(s).levels).toEqual([]);
  });
});

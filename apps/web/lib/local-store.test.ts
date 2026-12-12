import { describe, expect, it } from "vitest";
import { GUEST_KEY, MAX_GUEST_ATTEMPTS, guestMarkStarted, guestRecordResult, readGuest } from "./local-store";
import { createMemoryStorage } from "./memory-storage";

const T1 = new Date("2026-01-01T00:00:00Z");
const T2 = new Date("2026-01-02T00:00:00Z");
const full = (score: number, id: string) => ({
  lessonId: "l1", clientAttemptId: id, score, answers: {}, completion: { status: "completed" as const, score },
});

describe("local-store", () => {
  it("reads an empty snapshot when nothing is stored or the data is damaged", () => {
    const s = createMemoryStorage();
    expect(readGuest(s)).toEqual({ progress: [], attempts: [] });
    s.setItem(GUEST_KEY, "{not json");
    expect(readGuest(s)).toEqual({ progress: [], attempts: [] });
    s.setItem(GUEST_KEY, JSON.stringify({ progress: [{ bad: 1 }], attempts: "x" }));
    expect(readGuest(s)).toEqual({ progress: [], attempts: [] });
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

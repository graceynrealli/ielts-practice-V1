import type { PracticeResult } from "@ielts/shared";
import { readGuest } from "../lib/local-store";
import { finishInputFor, saveResult } from "../lib/save-result";
import { memoryStore } from "./helpers";

const result = (correct: boolean, index: number, extra: Partial<PracticeResult> = {}): PracticeResult => ({
  response: { type: "fill", text: "x" }, correct, levelIndex: 0, itemIndex: index, ...extra,
});
const run = (rights: boolean[]) => rights.map((ok, i) => result(ok, i));

describe("finishInputFor", () => {
  it("a full run at or above 70% completes the lesson", () => {
    const input = finishInputFor("l1", "a", { mode: "full", results: run([true, true, true, false, true, true, true, true, true, false]) });
    expect(input).toMatchObject({ lessonId: "l1", clientAttemptId: "a", score: 80, completes: true });
  });

  it("a full run below 70% is saved with its score but does not complete", () => {
    const input = finishInputFor("l1", "a", { mode: "full", results: run([true, false, false]) });
    expect(input.score).toBe(33);
    expect(input.completes).toBe(false);
  });

  it("69% fails and 70% passes", () => {
    expect(finishInputFor("l", "a", { mode: "full", results: run([true, true, true, true, true, true, true, false, false, false]) }).completes).toBe(true);
    expect(finishInputFor("l", "a", { mode: "full", results: run([true, true, true, true, true, true, false, false, false]) }).completes).toBe(false);
  });

  it("a timed-out item counts as wrong and is sent as an empty answer", () => {
    const input = finishInputFor("l", "a", { mode: "full", results: [result(true, 0), result(false, 1, { timedOut: true })] });
    expect(input.score).toBe(50);
    expect(input.completes).toBe(false);
    expect(input.answers["0:1"]).toMatchObject({ value: "", correct: false });
  });

  it("a retry never completes, even at 100%", () => {
    expect(finishInputFor("l", "a", { mode: "retry", results: run([true, true]) }).completes).toBe(false);
  });

  it("an open-only run has no score and completes", () => {
    const input = finishInputFor("l", "a", { mode: "full", results: [{ ...result(true, 0), correct: null }] });
    expect(input.score).toBeNull();
    expect(input.completes).toBe(true);
  });
});

describe("saving a failed run", () => {
  it("a guest failed run is stored as an attempt and the lesson stays not completed", async () => {
    const store = memoryStore();
    const input = finishInputFor("l1", "fail-1", { mode: "full", results: run([true, false, false]) });
    expect(await saveResult({ store, signedIn: false, send: jest.fn() }, input)).toBe("device");
    const saved = await readGuest(store);
    expect(saved.attempts.map((a) => a.clientAttemptId)).toEqual(["fail-1"]);
    expect(saved.attempts[0]).toMatchObject({ score: 33 });
    expect(saved.progress.filter((p) => p.status === "completed")).toEqual([]);
  });

  it("a signed-in failed run sends the attempt but no completed progress", async () => {
    const store = memoryStore();
    const send = jest.fn().mockResolvedValue(undefined);
    const input = finishInputFor("l1", "fail-2", { mode: "full", results: run([false, false]) });
    await saveResult({ store, signedIn: true, send }, input);
    expect(send).toHaveBeenCalledTimes(1);
    const job = send.mock.calls[0][0];
    expect(job.attempt).toMatchObject({ clientAttemptId: "fail-2", score: 0 });
    expect(job.progress).toBeNull();
  });
});

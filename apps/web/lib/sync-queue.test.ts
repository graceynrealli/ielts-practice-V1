import { ApiError } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { createMemoryStorage } from "./memory-storage";
import { QUEUE_KEY, enqueue, flushQueue, readQueue, type SyncJob } from "./sync-queue";

const job = (id: string): SyncJob => ({
  clientAttemptId: id,
  attempt: { lessonId: "l1", clientAttemptId: id, score: 80, answers: {} },
  progress: { status: "completed", score: 80 },
});

describe("sync-queue", () => {
  it("does not queue the same clientAttemptId twice", () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    enqueue(s, job("a"));
    expect(readQueue(s)).toHaveLength(1);
  });

  it("removes a job once it is sent, and clears the key when empty", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    const send = vi.fn(async () => undefined);
    expect(await flushQueue(s, send)).toEqual({ sent: 1, dropped: 0, pending: 0 });
    expect(s.data.has(QUEUE_KEY)).toBe(false);
  });

  it.each([
    ["network error", new TypeError("Failed to fetch")],
    ["5xx", new ApiError(503, "down")],
    ["401", new ApiError(401, "no token")],
  ])("keeps the job on %s and stops, keeping order", async (_name, error) => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    enqueue(s, job("b"));
    const send = vi.fn(async () => { throw error; });
    expect(await flushQueue(s, send)).toEqual({ sent: 0, dropped: 0, pending: 2 });
    expect(send).toHaveBeenCalledTimes(1);
    expect(readQueue(s).map((j) => j.clientAttemptId)).toEqual(["a", "b"]);
  });

  it("drops a job the server rejects for good (400) and carries on", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    enqueue(s, job("b"));
    const send = vi.fn(async (j: SyncJob) => { if (j.clientAttemptId === "a") throw new ApiError(400, "bad"); });
    expect(await flushQueue(s, send)).toEqual({ sent: 1, dropped: 1, pending: 0 });
  });

  it("retry after failure sends the same id again, and only until it succeeds", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    const seen: string[] = [];
    await flushQueue(s, async (j) => { seen.push(j.clientAttemptId); throw new TypeError("offline"); });
    await flushQueue(s, async (j) => { seen.push(j.clientAttemptId); });
    await flushQueue(s, async (j) => { seen.push(j.clientAttemptId); });
    expect(seen).toEqual(["a", "a"]);
  });

  it("runs one flush at a time: concurrent calls do not send a job twice", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => { release = r; });
    const send = vi.fn(async () => { await gate; });
    const first = flushQueue(s, send);
    const second = flushQueue(s, send);
    release();
    await Promise.all([first, second]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("ignores a damaged queue", () => {
    const s = createMemoryStorage();
    s.setItem(QUEUE_KEY, "oops");
    expect(readQueue(s)).toEqual([]);
  });
});

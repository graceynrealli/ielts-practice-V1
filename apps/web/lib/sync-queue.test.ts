import { ApiError } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { createMemoryStorage } from "./memory-storage";
import { QUEUE_KEY, enqueue, flushQueue, readQueue, type SyncJob } from "./sync-queue";

const job = (id: string): SyncJob => ({
  clientAttemptId: id,
  attempt: { lessonId: "l1", clientAttemptId: id, score: 80, answers: {} },
  progress: { status: "completed", score: 80 },
});

describe("flushQueue with a flush already running", () => {
  it("sends a job enqueued after the running flush read the queue, and returns its receipt", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => { release = r; });
    const sent: string[] = [];
    const send = vi.fn(async (j: SyncJob) => {
      sent.push(j.clientAttemptId);
      if (j.clientAttemptId === "a") await gate;
      return { xpAwarded: 10, firstPass: true, totalXp: sent.length * 10 };
    });
    const first = flushQueue(s, send);
    enqueue(s, job("b"));
    const second = flushQueue(s, send);
    release();
    await first;
    const out = await second;
    expect(sent).toEqual(["a", "b"]);
    expect(out.receipts["b"]).toBeDefined();
    expect(out.pending).toBe(0);
  });

  it("does not hammer a dead network: no second try when the running flush stopped on an error", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    const send = vi.fn(async () => { throw new TypeError("offline"); });
    const first = flushQueue(s, send);
    const second = flushQueue(s, send);
    await first;
    expect((await second).pending).toBe(1);
    expect(send).toHaveBeenCalledTimes(1);
  });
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
    expect(await flushQueue(s, send)).toEqual({ sent: 1, dropped: 0, pending: 0, receipts: {} });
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
    expect(await flushQueue(s, send)).toEqual({ sent: 0, dropped: 0, pending: 2, receipts: {} });
    expect(send).toHaveBeenCalledTimes(1);
    expect(readQueue(s).map((j) => j.clientAttemptId)).toEqual(["a", "b"]);
  });

  it("drops a job the server rejects for good (400) and carries on", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    enqueue(s, job("b"));
    const send = vi.fn(async (j: SyncJob) => { if (j.clientAttemptId === "a") throw new ApiError(400, "bad"); });
    expect(await flushQueue(s, send)).toEqual({ sent: 1, dropped: 1, pending: 0, receipts: {} });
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

describe("flushQueue receipts (AC38)", () => {
  it("returns the XP receipt of each sent job by clientAttemptId and none for a drop", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    enqueue(s, job("b"));
    const send = vi.fn(async (j: SyncJob) => {
      if (j.clientAttemptId === "b") throw new ApiError(400, "bad");
      return { xpAwarded: 20, firstPass: true, totalXp: 30 };
    });
    const out = await flushQueue(s, send);
    expect(out.receipts).toEqual({ a: { xpAwarded: 20, firstPass: true, totalXp: 30 } });
    expect(out.dropped).toBe(1);
  });

  it("an old job with no difficulty still sends, with no receipt", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("old"));
    const out = await flushQueue(s, async () => undefined);
    expect(out).toEqual({ sent: 1, dropped: 0, pending: 0, receipts: {} });
  });
});

import { ApiError } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { flushAndRefresh } from "./flush-and-refresh";
import { enqueue, type SyncJob } from "./sync-queue";

const storage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

const job = (id: string): SyncJob => ({ clientAttemptId: id, attempt: { lessonId: "l1", clientAttemptId: id, score: 80, answers: {} }, progress: null });

describe("flushAndRefresh", () => {
  it("refreshes the header once after results reach the server", async () => {
    const box = storage();
    enqueue(box, job("a"));
    enqueue(box, job("b"));
    const refresh = vi.fn();
    const result = await flushAndRefresh(box, async () => null, refresh);
    expect(result.sent).toBe(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("does not refresh when nothing was sent", async () => {
    const refresh = vi.fn();
    await flushAndRefresh(storage(), async () => null, refresh);
    const box = storage();
    enqueue(box, job("a"));
    await flushAndRefresh(box, async () => { throw new ApiError(503, "asleep"); }, refresh);
    expect(refresh).not.toHaveBeenCalled();
  });
});

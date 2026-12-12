import { describe, expect, it } from "vitest";
import { flushBeforeLogout, logoutAndClear, unsentMessage } from "./logout-flow";
import { GUEST_KEY } from "./local-store";
import { createMemoryStorage } from "./memory-storage";
import { QUEUE_KEY, enqueue, readQueue, type SyncJob } from "./sync-queue";

const job = (id: string): SyncJob => ({ clientAttemptId: id, attempt: { lessonId: "l1", clientAttemptId: id, score: 1, answers: {} }, progress: null });

describe("flushBeforeLogout", () => {
  it("returns 0 when everything is sent", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    expect(await flushBeforeLogout(s, async () => undefined, 50)).toBe(0);
  });

  it("returns how many remain after a network error", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    enqueue(s, job("b"));
    expect(await flushBeforeLogout(s, async () => { throw new Error("offline"); }, 50)).toBe(2);
  });

  it("gives up after the timeout and keeps the job", async () => {
    const s = createMemoryStorage();
    enqueue(s, job("a"));
    const never = () => new Promise<void>(() => undefined);
    expect(await flushBeforeLogout(s, never, 20)).toBe(1);
    expect(readQueue(s)).toHaveLength(1);
  });

  it("words the warning", () => {
    expect(unsentMessage(2)).toBe("Còn 2 kết quả chưa lưu lên máy chủ. Đăng xuất sẽ mất chúng.");
  });
});

describe("logoutAndClear", () => {
  const filled = () => {
    const s = createMemoryStorage();
    s.setItem(GUEST_KEY, "{}");
    enqueue(s, job("a"));
    return s;
  };

  it("clears the device when logout succeeds", async () => {
    const s = filled();
    expect(await logoutAndClear(s, async () => true)).toBe(true);
    expect(s.data.has(QUEUE_KEY)).toBe(false);
    expect(s.data.has(GUEST_KEY)).toBe(false);
  });

  it("keeps the data when logout fails or throws", async () => {
    const s = filled();
    expect(await logoutAndClear(s, async () => false)).toBe(false);
    expect(await logoutAndClear(s, async () => { throw new Error("x"); })).toBe(false);
    expect(s.data.has(QUEUE_KEY)).toBe(true);
    expect(s.data.has(GUEST_KEY)).toBe(true);
  });
});

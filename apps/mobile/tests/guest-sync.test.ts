import { ApiError, type ProgressEntry } from "@ielts/shared";
import { GUEST_KEY, guestMarkStarted, guestRecordResult, readGuest } from "../lib/local-store";
import { MAX_MERGE_ATTEMPTS, QUEUE_OWNER_KEY, claimQueue, mergeGuestIntoAccount, mergeNotice, stableAttemptId, type MergeApi } from "../lib/merge-guest";
import { QUEUE_KEY, enqueue, flushQueue, readQueue, type SyncJob } from "../lib/sync-queue";
import { saveResult, markStarted } from "../lib/save-result";
import { memoryStore } from "./helpers";

const job = (id: string, progress: SyncJob["progress"] = null): SyncJob => ({
  clientAttemptId: id,
  attempt: { lessonId: "l1", clientAttemptId: id, score: 50, answers: {} },
  progress,
});

describe("guest store", () => {
  it("never lowers a completed lesson when started again", async () => {
    const store = memoryStore();
    await guestRecordResult(store, { lessonId: "l1", clientAttemptId: "a", score: 80, answers: {}, completion: { status: "completed", score: 80 } });
    await guestMarkStarted(store, "l1");
    expect((await readGuest(store)).progress[0]).toMatchObject({ status: "completed", score: 80 });
  });

  it("stores an attempt once per clientAttemptId and ignores damaged data", async () => {
    const store = memoryStore();
    const r = { lessonId: "l1", clientAttemptId: "a", score: 1, answers: {}, completion: null };
    await guestRecordResult(store, r);
    await guestRecordResult(store, r);
    expect((await readGuest(store)).attempts).toHaveLength(1);
    expect(await readGuest(memoryStore({ [GUEST_KEY]: "{oops" }))).toEqual({ progress: [], attempts: [], levels: [] });
  });
});

describe("sync queue", () => {
  it("sends oldest first, keeps jobs on a network error and drops permanent rejections", async () => {
    const store = memoryStore();
    await enqueue(store, job("a"));
    await enqueue(store, job("a"));
    await enqueue(store, job("b"));
    expect(await readQueue(store)).toHaveLength(2);
    const sent: string[] = [];
    let res = await flushQueue(store, async (j) => { if (j.clientAttemptId === "b") throw new TypeError("offline"); sent.push(j.clientAttemptId); });
    expect(res).toMatchObject({ sent: 1, dropped: 0, pending: 1 });
    res = await flushQueue(store, async () => { throw new ApiError(400, "bad"); });
    expect(res).toMatchObject({ sent: 0, dropped: 1, pending: 0 });
    expect(store.data.has(QUEUE_KEY)).toBe(false);
  });

  it("keeps a job on 401", async () => {
    const store = memoryStore();
    await enqueue(store, job("a"));
    const res = await flushQueue(store, async () => { throw new ApiError(401, "x"); });
    expect(res.pending).toBe(1);
  });
});

describe("save result", () => {
  it("guest: writes on device; first-run completion keeps the best score", async () => {
    const store = memoryStore();
    const deps = { store, signedIn: false, send: jest.fn() };
    expect(await saveResult(deps, { lessonId: "l1", clientAttemptId: "a", score: 60, answers: {}, completes: true, mode: "full", passed: true })).toMatchObject({ status: "device" });
    expect(await saveResult(deps, { lessonId: "l1", clientAttemptId: "b", score: 100, answers: {}, completes: false, mode: "full", passed: false })).toMatchObject({ status: "device" });
    const g = await readGuest(store);
    expect(g.attempts).toHaveLength(2);
    expect(g.progress[0]).toMatchObject({ status: "completed", score: 60 });
    expect(deps.send).not.toHaveBeenCalled();
  });

  it("signed in: queues then sends; a retry only posts an attempt", async () => {
    const store = memoryStore();
    const send = jest.fn(async () => {});
    expect(await saveResult({ store, signedIn: true, send }, { lessonId: "l1", clientAttemptId: "a", score: 70, answers: {}, completes: true, mode: "full", passed: true })).toMatchObject({ status: "synced" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ progress: { status: "completed", score: 70 } }));
    await saveResult({ store, signedIn: true, send }, { lessonId: "l1", clientAttemptId: "b", score: 100, answers: {}, completes: false, mode: "full", passed: false });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ progress: null }));
  });

  it("signed in offline: stays queued", async () => {
    const store = memoryStore();
    const send = jest.fn(async () => { throw new TypeError("offline"); });
    expect(await saveResult({ store, signedIn: true, send }, { lessonId: "l1", clientAttemptId: "a", score: null, answers: {}, completes: true, mode: "full", passed: true })).toMatchObject({ status: "queued" });
    expect(await readQueue(store)).toHaveLength(1);
    expect((await readQueue(store))[0]?.attempt.score).toBe(0);
  });

  it("markStarted: guest writes locally, signed in puts in_progress and ignores errors", async () => {
    const store = memoryStore();
    const putProgress = jest.fn(async () => { throw new TypeError("offline"); });
    await markStarted({ store, signedIn: false, send: jest.fn(), putProgress }, "l1");
    expect((await readGuest(store)).progress[0]?.status).toBe("in_progress");
    await expect(markStarted({ store, signedIn: true, send: jest.fn(), putProgress }, "l2")).resolves.toBeUndefined();
    expect(putProgress).toHaveBeenCalledWith("l2", { status: "in_progress" });
  });
});

describe("merge guest into account", () => {
  const entry = (lessonId: string, status: ProgressEntry["status"], score: number | null): ProgressEntry => ({ lessonId, status, score, updatedAt: "2026-01-01T00:00:00.000Z" });
  const api = (over: Partial<MergeApi> = {}): MergeApi => ({
    fetchProgress: async () => [],
    putProgress: jest.fn(async () => {}),
    postAttempt: jest.fn(async () => {}),
    ...over,
  });
  const seedGuest = async (attempts = 1) => {
    const store = memoryStore();
    await guestRecordResult(store, { lessonId: "l1", clientAttemptId: "a0", score: 90, answers: {}, completion: { status: "completed", score: 90 } });
    for (let i = 1; i < attempts; i += 1) {
      await guestRecordResult(store, { lessonId: "l1", clientAttemptId: `a${i}`, score: 10, answers: {}, completion: null }, new Date(2026, 0, 1, 0, i));
    }
    return store;
  };

  it("uploads, posts attempts with uuid ids and clears guest data only on success", async () => {
    const store = await seedGuest();
    const a = api();
    const out = await mergeGuestIntoAccount(store, a);
    expect(out).toEqual({ status: "merged", lessons: 1, skipped: 0, xp: 0, guestXp: 0 });
    expect(a.putProgress).toHaveBeenCalledWith("l1", { status: "completed", score: 90 });
    expect(store.data.has(GUEST_KEY)).toBe(false);
  });

  it("keeps guest data when any step fails, then a retry sends the same attempt id", async () => {
    const store = await seedGuest();
    const ids: string[] = [];
    let fail = true;
    const a = api({ postAttempt: async (x) => { ids.push(x.clientAttemptId ?? ""); if (fail) throw new TypeError("offline"); } });
    expect(await mergeGuestIntoAccount(store, a)).toEqual({ status: "failed" });
    expect(store.data.has(GUEST_KEY)).toBe(true);
    fail = false;
    expect((await mergeGuestIntoAccount(store, a)).status).toBe("merged");
    expect(ids[0]).toBe(ids[1]);
    expect(ids[0]).toBe(stableAttemptId("a0"));
    expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("sends at most the latest 50 attempts", async () => {
    const store = await seedGuest(60);
    const a = api();
    await mergeGuestIntoAccount(store, a);
    expect((a.postAttempt as jest.Mock).mock.calls).toHaveLength(MAX_MERGE_ATTEMPTS);
  });

  it("skips a lesson the server refuses for good", async () => {
    const store = await seedGuest();
    const a = api({ putProgress: async () => { throw new ApiError(404, "no lesson"); } });
    expect(await mergeGuestIntoAccount(store, a)).toEqual({ status: "merged", lessons: 0, skipped: 1, xp: 0, guestXp: 0 });
    expect(a.postAttempt).not.toHaveBeenCalled();
  });

  it("does not lower server progress and does nothing when empty", async () => {
    const store = await seedGuest();
    const a = api({ fetchProgress: async () => [entry("l1", "completed", 95)] });
    await mergeGuestIntoAccount(store, a);
    expect(a.putProgress).not.toHaveBeenCalled();
    expect(await mergeGuestIntoAccount(memoryStore(), api())).toEqual({ status: "none" });
  });

  it("formats the notice", () => {
    expect(mergeNotice(3)).toBe("Đã gộp tiến độ của bạn: 3 bài.");
    expect(mergeNotice(3, 1)).toBe("Đã gộp tiến độ của bạn: 3 bài. 1 bài bị bỏ qua.");
  });
});

describe("claimQueue", () => {
  it("drops jobs with no owner or another owner, keeps own", async () => {
    const store = memoryStore();
    await enqueue(store, job("a"));
    await claimQueue(store, "u1");
    expect(await readQueue(store)).toHaveLength(0);
    expect(store.data.get(QUEUE_OWNER_KEY)).toBe("u1");
    await enqueue(store, job("b"));
    await claimQueue(store, "u1");
    expect(await readQueue(store)).toHaveLength(1);
    await claimQueue(store, "u2");
    expect(await readQueue(store)).toHaveLength(0);
  });
});

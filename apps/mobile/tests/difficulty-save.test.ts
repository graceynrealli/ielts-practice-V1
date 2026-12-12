import { ApiError, type AttemptCreated, type PracticeResult, type ProgressEntry } from "@ielts/shared";
import { guestEntries, readGuest } from "../lib/local-store";
import { clearDeviceData, mergeGuestIntoAccount, mergeNotice, type MergeApi } from "../lib/merge-guest";
import { finishInputFor, receiptFromServer, saveResult } from "../lib/save-result";
import { QUEUE_KEY, enqueue, flushQueue, readQueue } from "../lib/sync-queue";
import { XP_CONFIG_KEY, loadXpConfig, readCachedXpConfig } from "../lib/xp-config";
import { XP_CACHE_KEY, loadXp, loadProgress } from "../lib/me-data";
import { memoryStore } from "./helpers";

const res = (correct: boolean | null, levelIndex: number, itemIndex = 0): PracticeResult => ({
  response: { type: "fill", text: "x" }, correct, levelIndex, itemIndex,
});
const ctx = { difficulty: "medium", indexMap: [3, 4] } as const;
const finish = (id: string, rights: boolean[], mode: "full" | "retry" = "full") =>
  finishInputFor("l1", id, { mode, results: rights.map((r, i) => res(r, i)) }, ctx);

describe("finishInputFor with a difficulty", () => {
  it("keys the answers by the exercise index of the whole lesson (AC26)", () => {
    const input = finish("a", [true, true]);
    expect(Object.keys(input.answers)).toEqual(["3:0", "4:0"]);
    expect(input).toMatchObject({ difficulty: "medium", mode: "full", passed: true, completes: true });
  });

  it("a retry or a failed run is never a pass that completes", () => {
    expect(finish("a", [true, false])).toMatchObject({ passed: false, completes: false });
    expect(finish("a", [true, true], "retry")).toMatchObject({ mode: "retry", completes: false });
  });

  it("an open-only level has score null but still passes", () => {
    const input = finishInputFor("l1", "a", { mode: "full", results: [res(null, 0)] }, ctx);
    expect(input).toMatchObject({ score: null, passed: true, completes: true });
  });

  it("without a difficulty the answers keep their own indexes", () => {
    expect(Object.keys(finishInputFor("l1", "a", { mode: "full", results: [res(true, 2)] }).answers)).toEqual(["2:0"]);
  });
});

describe("guest saves with XP (AC14, AC45)", () => {
  it("the first pass of a level gives its XP once; a repeat gives none", async () => {
    const store = memoryStore();
    const deps = { store, signedIn: false, send: jest.fn() };
    expect((await saveResult(deps, finish("a", [true, true]))).receipt).toEqual({ kind: "got", xpAwarded: 20, firstPass: true });
    expect((await saveResult(deps, finish("b", [true, true]))).receipt).toEqual({ kind: "got", xpAwarded: 0, firstPass: false });
    const snap = await readGuest(store);
    expect(snap.levels).toEqual([{ lessonId: "l1", difficulty: "medium", status: "passed", bestScore: 100, xpAwarded: 20 }]);
    expect(snap.attempts.map((x) => [x.difficulty, x.xpAwarded])).toEqual([["medium", 20], ["medium", 0]]);
    expect(snap.progress[0]).toMatchObject({ status: "completed", highestDifficulty: "medium" });
  });

  it("a failed run is 'attempted' with no XP, and a retry changes no level", async () => {
    const store = memoryStore();
    const deps = { store, signedIn: false, send: jest.fn() };
    await saveResult(deps, finish("a", [true, false]));
    await saveResult(deps, finish("b", [true, true], "retry"));
    const snap = await readGuest(store);
    expect(snap.levels).toEqual([{ lessonId: "l1", difficulty: "medium", status: "attempted", bestScore: 50, xpAwarded: 0 }]);
    expect(snap.progress).toEqual([]);
  });

  it("uses the last loaded XP config, and 10/20/30 before any was loaded", async () => {
    const store = memoryStore({ [XP_CONFIG_KEY]: JSON.stringify({ easy: 5, medium: 50, hard: 500 }) });
    const out = await saveResult({ store, signedIn: false, send: jest.fn() }, finish("a", [true]));
    expect(out.receipt).toEqual({ kind: "got", xpAwarded: 50, firstPass: true });
    const fresh = await saveResult({ store: memoryStore(), signedIn: false, send: jest.fn() }, finish("a", [true]));
    expect(fresh.receipt).toEqual({ kind: "got", xpAwarded: 20, firstPass: true });
  });

  it("reads a snapshot saved before FEAT-014 (no levels) without error", async () => {
    const store = memoryStore({ "ielts-guest-v1": JSON.stringify({ progress: [], attempts: [{ clientAttemptId: "o", lessonId: "l", score: 80, answers: {}, createdAt: "2026-01-01T00:00:00Z" }] }) });
    const snap = await readGuest(store);
    expect(snap.levels).toEqual([]);
    expect(snap.attempts).toHaveLength(1);
  });

  it("guestEntries shows each lesson with its level results and highest difficulty passed", async () => {
    const store = memoryStore();
    const deps = { store, signedIn: false, send: jest.fn() };
    await saveResult(deps, finish("a", [true, false])); // medium attempted only: no progress entry yet
    const [entry] = guestEntries(await readGuest(store));
    expect(entry).toMatchObject({ lessonId: "l1", status: "in_progress", levels: [{ difficulty: "medium", status: "attempted" }], highestDifficulty: null });
    await saveResult(deps, finish("b", [true, true]));
    expect((await loadProgress("local", store, { getProgress: jest.fn() } as never))[0]).toMatchObject({ highestDifficulty: "medium" });
  });
});

describe("signed-in saves", () => {
  const created = (over: Partial<AttemptCreated> = {}): AttemptCreated => ({ id: "s", xpAwarded: 20, firstPass: true, totalXp: 50, ...over });

  it("queues the attempt with its difficulty, mode and passed flag, then returns the server's XP", async () => {
    const store = memoryStore();
    let sent: unknown;
    const send = jest.fn(async (job) => { sent = job; return created(); });
    const out = await saveResult({ store, signedIn: true, userId: "u", send }, finish("a", [true, true]));
    expect(out).toEqual({ status: "synced", receipt: { kind: "got", xpAwarded: 20, firstPass: true } });
    expect(sent).toMatchObject({
      attempt: { difficulty: "medium", mode: "full", passed: true, answers: { "3:0": expect.anything() } },
      progress: { status: "completed", score: 100, difficulty: "medium" },
    });
  });

  it("offline: the result waits in the queue (with its difficulty) and the XP shows 'later'", async () => {
    const store = memoryStore();
    const send = jest.fn(async () => { throw new TypeError("offline"); });
    const out = await saveResult({ store, signedIn: true, userId: "u", send }, finish("a", [true, true]));
    expect(out).toEqual({ status: "queued", receipt: { kind: "later" } });
    expect((await readQueue(store))[0]?.attempt).toMatchObject({ difficulty: "medium", passed: true });
  });

  it("a rejected result says nothing about XP", async () => {
    const send = jest.fn(async () => { throw new ApiError(422, "no"); });
    const out = await saveResult({ store: memoryStore(), signedIn: true, userId: "u", send }, finish("a", [true, true]));
    expect(out).toEqual({ status: "dropped", receipt: { kind: "unknown" } });
  });

  it("a failed run sends no progress", async () => {
    const send = jest.fn(async () => created({ xpAwarded: 0, firstPass: false }));
    await saveResult({ store: memoryStore(), signedIn: true, userId: "u", send }, finish("a", [false]));
    expect((send.mock.calls[0] as unknown as [{ progress: unknown }])[0].progress).toBeNull();
  });

  it("receiptFromServer: an old server (no totalXp, nothing awarded) says nothing; a repeat pass says 'already'", () => {
    expect(receiptFromServer({ id: "s", xpAwarded: 0, firstPass: false }, false)).toEqual({ kind: "unknown" });
    expect(receiptFromServer({ id: "s", xpAwarded: 0, firstPass: false, totalXp: 40 }, false)).toEqual({ kind: "got", xpAwarded: 0, firstPass: false });
    expect(receiptFromServer(undefined, true)).toEqual({ kind: "later" });
  });
});

describe("guest merge with levels (AC15, AC46)", () => {
  const entry = (lessonId: string, over: Partial<ProgressEntry> = {}): ProgressEntry => ({
    lessonId, status: "completed", score: 100, updatedAt: "2026-01-01T00:00:00.000Z", ...over,
  });
  const api = (over: Partial<MergeApi> = {}): MergeApi => ({
    fetchProgress: async () => [],
    putProgress: jest.fn(async () => ({ xpAwarded: 20 })),
    postAttempt: jest.fn(async () => {}),
    ...over,
  });
  const seed = async () => {
    const store = memoryStore();
    const deps = { store, signedIn: false, send: jest.fn() };
    await saveResult(deps, finish("a", [true, true]));
    await saveResult(deps, finishInputFor("l2", "b", { mode: "full", results: [res(true, 0), res(false, 1)] }, { difficulty: "hard", indexMap: [0, 1] }));
    return store;
  };

  it("sends every difficulty result in the progress call, with no XP field, and the attempts with their level", async () => {
    const store = await seed();
    const a = api();
    const out = await mergeGuestIntoAccount(store, a);
    expect(out).toEqual({ status: "merged", lessons: 2, skipped: 0, xp: 40, guestXp: 20 });
    const calls = (a.putProgress as jest.Mock).mock.calls as [string, Record<string, unknown>][];
    expect(calls.find(([id]) => id === "l1")?.[1]).toEqual({
      status: "completed", score: 100, levels: [{ difficulty: "medium", status: "passed", score: 100 }],
    });
    expect(calls.find(([id]) => id === "l2")?.[1]).toEqual({
      status: "in_progress", levels: [{ difficulty: "hard", status: "attempted", score: 50 }],
    });
    expect(JSON.stringify(calls)).not.toMatch(/xp/i);
    const posted = (a.postAttempt as jest.Mock).mock.calls.map((c) => c[0]);
    expect(posted[0]).toMatchObject({ difficulty: "medium", mode: "full", passed: true });
  });

  it("a level the server already has passed is not uploaded again, so XP is never counted twice", async () => {
    const store = await seed();
    const a = api({
      fetchProgress: async () => [
        entry("l1", { highestDifficulty: "medium", levels: [{ difficulty: "medium", status: "passed", bestScore: 100 }] }),
      ],
    });
    await mergeGuestIntoAccount(store, a);
    const ids = (a.putProgress as jest.Mock).mock.calls.map((c) => c[0]);
    expect(ids).toEqual(["l2"]);
  });

  it("keeps the guest data when the progress call fails, and a repeat gives the same request", async () => {
    const store = await seed();
    let fail = true;
    const put = jest.fn(async () => { if (fail) throw new TypeError("offline"); return { xpAwarded: 0 }; });
    expect((await mergeGuestIntoAccount(store, api({ putProgress: put }))).status).toBe("failed");
    expect((await readGuest(store)).levels).toHaveLength(2);
    fail = false;
    expect((await mergeGuestIntoAccount(store, api({ putProgress: put }))).status).toBe("merged");
  });

  it("works with an API that answers nothing from putProgress (older sender)", async () => {
    const store = await seed();
    const out = await mergeGuestIntoAccount(store, api({ putProgress: async () => {} }));
    expect(out).toMatchObject({ status: "merged", xp: 0, guestXp: 20 });
  });

  it("the notice tells the learner when the server's XP differs from the device's", () => {
    expect(mergeNotice(2, 0, { server: 20, guest: 20 })).toBe("Đã gộp tiến độ của bạn: 2 bài. Bạn nhận +20 XP.");
    expect(mergeNotice(2, 0, { server: 10, guest: 20 })).toContain("XP do máy chủ tính: +10 XP (trên máy hiện 20 XP)");
    expect(mergeNotice(1, 0, { server: 0, guest: 0 })).toBe("Đã gộp tiến độ của bạn: 1 bài.");
  });
});

describe("xp config and totals", () => {
  it("loadXpConfig remembers what the API says and falls back to it, then to 10/20/30", async () => {
    const store = memoryStore();
    expect(await loadXpConfig(store, { getXpConfig: async () => ({ easy: 1, medium: 2, hard: 3 }) })).toEqual({ easy: 1, medium: 2, hard: 3 });
    const down = { getXpConfig: async (): Promise<never> => { throw new ApiError(404, "old api") } };
    expect(await loadXpConfig(store, down)).toEqual({ easy: 1, medium: 2, hard: 3 });
    expect(await loadXpConfig(memoryStore(), down)).toEqual({ easy: 10, medium: 20, hard: 30 });
  });

  it("a damaged cached config reads as the default", async () => {
    expect(await readCachedXpConfig(memoryStore({ [XP_CONFIG_KEY]: "{oops" }))).toEqual({ easy: 10, medium: 20, hard: 30 });
    expect(await readCachedXpConfig(memoryStore({ [XP_CONFIG_KEY]: JSON.stringify({ easy: -1, medium: 2, hard: 3 }) }))).toEqual({ easy: 10, medium: 20, hard: 30 });
  });

  it("loadXp: guest total from the device; account from /me/stats, remembered for offline", async () => {
    const store = memoryStore();
    await saveResult({ store, signedIn: false, send: jest.fn() }, finish("a", [true]));
    expect(await loadXp("local", store, { getStats: jest.fn() } as never)).toMatchObject({ total: 20, byDifficulty: { easy: 0, medium: 20, hard: 0 } });

    const acct = memoryStore();
    const stats = { totalXp: 70, xpByDifficulty: { easy: 10, medium: 20, hard: 40 } };
    expect((await loadXp("server", acct, { getStats: async () => stats } as never, "u1")).total).toBe(70);
    expect(acct.data.has(XP_CACHE_KEY)).toBe(true);
    const offline = { getStats: async (): Promise<never> => { throw new TypeError("offline"); } } as never;
    expect(await loadXp("server", acct, offline, "u1")).toMatchObject({ total: 70, byDifficulty: stats.xpByDifficulty });
    await expect(loadXp("server", memoryStore(), offline, "u1")).rejects.toThrow();
    // another account never reads u1's remembered number
    await expect(loadXp("server", acct, offline, "u2")).rejects.toThrow();
  });

  it("loadXp: an old server without totalXp is unknown (null), not 0, and is not remembered", async () => {
    const acct = memoryStore();
    const old = { getStats: async () => ({ currentStreakDays: 0 }) } as never;
    expect((await loadXp("server", acct, old, "u1")).total).toBeNull();
    expect(acct.data.has(XP_CACHE_KEY)).toBe(false);
  });

  it("clearDeviceData removes the remembered XP", async () => {
    const store = memoryStore({ [XP_CACHE_KEY]: "{}" });
    await clearDeviceData(store);
    expect(store.data.has(XP_CACHE_KEY)).toBe(false);
  });

  it("saveResult goes again when an earlier flush in flight did not include the new job", async () => {
    const store = memoryStore();
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => { release = r; });
    const created = (id: string) => ({ id, xpAwarded: 20, firstPass: true, totalXp: 20 });
    const first = { clientAttemptId: "old", attempt: { lessonId: "a", clientAttemptId: "old", score: 1, answers: {} }, progress: null };
    await enqueue(store, first);
    const send = jest.fn(async (job: { clientAttemptId: string }) => {
      if (job.clientAttemptId === "old") await gate;
      return created(job.clientAttemptId);
    });
    const earlier = flushQueue(store, send); // in flight, has read only "old"
    const saving = saveResult({ store, signedIn: true, userId: "u1", send }, finish("a", [true]));
    release();
    await earlier;
    const out = await saving;
    expect(out.receipt).toMatchObject({ kind: "got", xpAwarded: 20 });
    expect(out.status).toBe("synced");
  });
});

it("an old queued job without a difficulty is still a valid job", async () => {
  const store = memoryStore({ [QUEUE_KEY]: JSON.stringify([{ clientAttemptId: "o", attempt: { lessonId: "l", clientAttemptId: "o", score: 5, answers: {} }, progress: null }]) });
  expect(await readQueue(store)).toHaveLength(1);
});

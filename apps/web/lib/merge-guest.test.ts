import { ApiError, type AttemptCreate, type ProgressEntry, type ProgressUpdate } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { GUEST_KEY, guestRecordResult, readGuest } from "./local-store";
import {
  MAX_MERGE_ATTEMPTS, QUEUE_OWNER_KEY, claimQueue, clearDeviceData, mergeGuestIntoAccount, mergeNotice, stableAttemptId, type MergeApi,
} from "./merge-guest";
import { createMemoryStorage } from "./memory-storage";
import { QUEUE_KEY, enqueue, readQueue } from "./sync-queue";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const guestWith = (count: number, completedLesson = "l1") => {
  const s = createMemoryStorage();
  for (let i = 0; i < count; i += 1) {
    guestRecordResult(
      s,
      { lessonId: i === 0 ? completedLesson : "l2", clientAttemptId: uuid(i), score: 80, answers: {}, completion: i === 0 ? { status: "completed", score: 80 } : null },
      new Date(2026, 0, 1, 0, i),
    );
  }
  return s;
};

const makeApi = (remote: ProgressEntry[] = [], overrides: Partial<MergeApi> = {}) => {
  const puts: Array<[string, ProgressUpdate]> = [];
  const posts: AttemptCreate[] = [];
  const api: MergeApi = {
    fetchProgress: async () => remote,
    putProgress: async (id, u) => { puts.push([id, u]); },
    postAttempt: async (a) => { posts.push(a); },
    ...overrides,
  };
  return { api, puts, posts };
};

describe("mergeGuestIntoAccount", () => {
  it("does nothing when the device has no guest data", async () => {
    const { api, puts } = makeApi();
    expect(await mergeGuestIntoAccount(createMemoryStorage(), api)).toEqual({ status: "none" });
    expect(puts).toHaveLength(0);
  });

  it("uploads, then clears guest data only after every step succeeded (AC12)", async () => {
    const s = guestWith(3);
    const { api, puts, posts } = makeApi();
    expect(await mergeGuestIntoAccount(s, api)).toEqual({ status: "merged", lessons: 1, skipped: 0 });
    expect(puts).toEqual([["l1", { status: "completed", score: 80 }]]);
    expect(posts).toHaveLength(3);
    expect(s.data.has(GUEST_KEY)).toBe(false);
  });

  it("uploads only what raises the account, never lowers it (AC10)", async () => {
    const s = guestWith(1);
    const remote: ProgressEntry[] = [{ lessonId: "l1", status: "completed", score: 95, updatedAt: "2026-02-01T00:00:00.000Z" }];
    const { api, puts } = makeApi(remote);
    await mergeGuestIntoAccount(s, api);
    expect(puts).toHaveLength(0);
  });

  it.each([
    ["progress fetch", { fetchProgress: async () => { throw new TypeError("offline"); } }],
    ["progress put", { putProgress: async () => { throw new ApiError(503, "down"); } }],
    ["attempt post", { postAttempt: async () => { throw new ApiError(500, "boom"); } }],
    ["401", { postAttempt: async () => { throw new ApiError(401, "no") ; } }],
  ])("keeps guest data when %s fails midway (AC13)", async (_n, overrides) => {
    const s = guestWith(3);
    const before = s.data.get(GUEST_KEY);
    const { api } = makeApi([], overrides);
    expect(await mergeGuestIntoAccount(s, api)).toEqual({ status: "failed" });
    expect(s.data.get(GUEST_KEY)).toBe(before);
  });

  it("a retry after failure succeeds and sends the same attempt ids (no duplicates)", async () => {
    const s = guestWith(3);
    const first = makeApi([], { postAttempt: async () => { throw new TypeError("offline"); } });
    await mergeGuestIntoAccount(s, first.api);
    const second = makeApi();
    expect((await mergeGuestIntoAccount(s, second.api)).status).toBe("merged");
    expect(second.posts.map((p) => p.clientAttemptId)).toEqual([uuid(0), uuid(1), uuid(2)]);
    expect(new Set(second.posts.map((p) => p.clientAttemptId)).size).toBe(3);
  });

  it("sends at most the 50 latest attempts, in order (AC11)", async () => {
    const s = guestWith(80);
    const { api, posts } = makeApi();
    await mergeGuestIntoAccount(s, api);
    expect(posts).toHaveLength(MAX_MERGE_ATTEMPTS);
    expect(posts[0]?.clientAttemptId).toBe(uuid(30));
    expect(posts.at(-1)?.clientAttemptId).toBe(uuid(79));
  });

  it("skips lessons the roadmap does not know (404) and still merges the rest", async () => {
    const s = guestWith(2);
    const { api, posts } = makeApi([], {
      putProgress: async (id) => { if (id === "l1") throw new ApiError(404, "no lesson"); },
      postAttempt: async (a) => { if (a.lessonId === "l2") throw new ApiError(404, "no lesson"); posts.push(a); },
    });
    expect(await mergeGuestIntoAccount(s, api)).toEqual({ status: "merged", lessons: 0, skipped: 2 });
    expect(s.data.has(GUEST_KEY)).toBe(false);
    expect(posts).toHaveLength(0);
  });

  it("runs one merge at a time", async () => {
    const s = guestWith(1);
    const { api, puts } = makeApi();
    await Promise.all([mergeGuestIntoAccount(s, api), mergeGuestIntoAccount(s, api)]);
    expect(puts).toHaveLength(1);
  });
});

describe("stableAttemptId", () => {
  it("keeps a uuid and derives the same valid uuid for other ids", () => {
    expect(stableAttemptId(uuid(7))).toBe(uuid(7));
    expect(stableAttemptId("abc")).toMatch(UUID);
    expect(stableAttemptId("abc")).toBe(stableAttemptId("abc"));
    expect(stableAttemptId("abc")).not.toBe(stableAttemptId("abd"));
  });
});

describe("device cleanup", () => {
  it("logout leaves an empty guest device (AC14)", () => {
    const s = guestWith(2);
    enqueue(s, { clientAttemptId: "q", attempt: { lessonId: "l1", clientAttemptId: "q", score: 1, answers: {} }, progress: null });
    claimQueue(s, "u1");
    clearDeviceData(s);
    expect(readGuest(s)).toEqual({ progress: [], attempts: [] });
    expect(readQueue(s)).toEqual([]);
    expect(s.data.has(QUEUE_OWNER_KEY)).toBe(false);
  });

  it("does not hand one account's waiting jobs to another account", () => {
    const s = createMemoryStorage();
    claimQueue(s, "u1");
    enqueue(s, { clientAttemptId: "q", attempt: { lessonId: "l1", clientAttemptId: "q", score: 1, answers: {} }, progress: null });
    claimQueue(s, "u1");
    expect(readQueue(s)).toHaveLength(1);
    claimQueue(s, "u2");
    expect(s.data.has(QUEUE_KEY)).toBe(false);
    expect(s.data.get(QUEUE_OWNER_KEY)).toBe("u2");
  });

  it("formats the notice", () => {
    expect(mergeNotice(3)).toBe("Đã gộp tiến độ của bạn: 3 bài.");
    expect(mergeNotice(3, 2)).toBe("Đã gộp tiến độ của bạn: 3 bài. 2 bài bị bỏ qua.");
  });

  it("drops a queue that has no owner instead of giving it to the next user", () => {
    const s = createMemoryStorage();
    enqueue(s, { clientAttemptId: "q", attempt: { lessonId: "l1", clientAttemptId: "q", score: 1, answers: {} }, progress: null });
    claimQueue(s, "u1");
    expect(s.data.has(QUEUE_KEY)).toBe(false);
    expect(s.data.get(QUEUE_OWNER_KEY)).toBe("u1");
  });
});

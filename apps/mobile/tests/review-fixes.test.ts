import { ApiError } from "@ielts/shared";
import { activateUser } from "../lib/account-sync";
import { GUEST_KEY } from "../lib/local-store";
import { performLogout } from "../lib/logout-flow";
import { QUEUE_OWNER_KEY } from "../lib/merge-guest";
import { SAVE_MESSAGES, saveResult, statusAfterFlush } from "../lib/save-result";
import { QUEUE_KEY, enqueue, type SyncJob } from "../lib/sync-queue";
import { memoryStore } from "./helpers";

const job = (id: string): SyncJob => ({ clientAttemptId: id, attempt: { lessonId: "l", clientAttemptId: id, score: 1, answers: {} }, progress: null });
const g = globalThis as unknown as { __DEV__: boolean };

describe("mock login is dev only", () => {
  const original = g.__DEV__;
  afterEach(() => { g.__DEV__ = original; jest.resetModules(); delete process.env.EXPO_PUBLIC_AUTH_MOCK; });

  it("is off when __DEV__ is false even if the env flag is set", () => {
    process.env.EXPO_PUBLIC_AUTH_MOCK = "true";
    g.__DEV__ = false;
    jest.isolateModules(() => {
      expect((jest.requireActual("../lib/auth") as typeof import("../lib/auth")).MOCK_ENABLED).toBe(false);
    });
    g.__DEV__ = true;
    jest.isolateModules(() => {
      expect((jest.requireActual("../lib/auth") as typeof import("../lib/auth")).MOCK_ENABLED).toBe(true);
    });
  });

  it("loginWithMock refuses outside dev without calling the network", async () => {
    g.__DEV__ = false;
    const fetchSpy = jest.spyOn(globalThis, "fetch");
    const { loginWithMock } = jest.requireActual("../lib/auth") as typeof import("../lib/auth");
    await expect(loginWithMock()).rejects.toMatchObject({ status: 403 });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe("logout keeps unmerged guest data safe", () => {
  const guestJson = JSON.stringify({ progress: [], attempts: [{ lessonId: "l", clientAttemptId: "a", score: 1, answers: {}, createdAt: "2026-01-01T00:00:00Z" }] });
  const deps = (store: ReturnType<typeof memoryStore>) => ({
    store, send: jest.fn(async () => {}), confirmUnsent: jest.fn(async () => false),
    revoke: jest.fn(async () => {}), clearTokens: jest.fn(async () => {}), flushTimeoutMs: 50,
  });

  it("counts unmerged guest results in the warning and keeps them when declined", async () => {
    const store = memoryStore({ [GUEST_KEY]: guestJson });
    const d = deps(store);
    expect(await performLogout(d)).toBe("cancelled");
    expect(d.confirmUnsent).toHaveBeenCalledWith(1);
    expect(store.data.has(GUEST_KEY)).toBe(true);
    expect(d.revoke).not.toHaveBeenCalled();
  });

  it("adds queued jobs and guest results together", async () => {
    const store = memoryStore({ [GUEST_KEY]: guestJson });
    await enqueue(store, job("q"));
    const d = { ...deps(store), send: jest.fn(async () => { throw new TypeError("offline"); }) };
    await performLogout(d);
    expect(d.confirmUnsent).toHaveBeenCalledWith(2);
  });

  it.each([400, 404, 422])("a %i from logout keeps the data and fails", async (status) => {
    const store = memoryStore({ [GUEST_KEY]: "{}" });
    const d = { ...deps(store), revoke: jest.fn(async () => { throw new ApiError(status, "x"); }) };
    expect(await performLogout(d)).toBe("failed");
    expect(d.clearTokens).not.toHaveBeenCalled();
    expect(store.data.has(GUEST_KEY)).toBe(true);
  });

  it.each([401, 403])("a %i from logout means the session is gone: device is cleaned", async (status) => {
    const store = memoryStore({ [GUEST_KEY]: "{}" });
    const d = { ...deps(store), revoke: jest.fn(async () => { throw new ApiError(status, "x"); }) };
    expect(await performLogout(d)).toBe("done");
    expect(d.clearTokens).toHaveBeenCalled();
  });
});

describe("restoreSession only ends the session on 400/401/403", () => {
  const run = async (status: number) => {
    jest.resetModules();
    const endSession = jest.fn(async () => {});
    const readMe = jest.fn(async () => ({ id: "u", email: "e@x.vn", name: "An" }));
    jest.doMock("../lib/token-store", () => ({
      tokenStore: { readTokens: async () => ({ accessToken: "a", refreshToken: "r", expiresIn: 1 }), endSession, readMe, writeMe: async () => {} },
    }));
    jest.doMock("../lib/api", () => ({
      API_URL: "http://x",
      api: { getMe: async () => { const { ApiError: Fresh } = jest.requireActual("@ielts/shared") as typeof import("@ielts/shared"); throw new Fresh(status, "x"); } },
    }));
    const { restoreSession } = jest.requireActual("../lib/auth") as typeof import("../lib/auth");
    const me = await restoreSession();
    jest.dontMock("../lib/token-store");
    jest.dontMock("../lib/api");
    return { me, endSession };
  };
  it.each([400, 401, 403])("ends on %i", async (s) => {
    const { me, endSession } = await run(s);
    expect(me).toBeNull();
    expect(endSession).toHaveBeenCalled();
  });
  it.each([404, 409, 422, 500])("keeps the session on %i", async (s) => {
    const { me, endSession } = await run(s);
    expect(me?.id).toBe("u");
    expect(endSession).not.toHaveBeenCalled();
  });
});

describe("queue ownership", () => {
  it("activateUser claims the queue before the user becomes active", async () => {
    const store = memoryStore({ [QUEUE_OWNER_KEY]: "old" });
    await enqueue(store, job("a"));
    let queueAtApply: string | null | undefined;
    await activateUser(store, { id: "new", email: "e@x.vn", name: "B" }, () => { queueAtApply = store.data.get(QUEUE_KEY) ?? null; });
    expect(queueAtApply).toBeNull();
    expect(store.data.get(QUEUE_OWNER_KEY)).toBe("new");
  });

  it("saveResult drops another account's jobs before sending", async () => {
    const store = memoryStore({ [QUEUE_OWNER_KEY]: "old" });
    await enqueue(store, job("old-job"));
    const sent: string[] = [];
    const send = jest.fn(async (j: SyncJob) => { sent.push(j.clientAttemptId); });
    await saveResult({ store, signedIn: true, userId: "new", send }, { lessonId: "l", clientAttemptId: "mine", score: 5, answers: {}, completes: false, mode: "full", passed: false });
    expect(sent).toEqual(["mine"]);
  });
});

describe("dropped jobs are reported", () => {
  it("statusAfterFlush says dropped first, with its message", () => {
    expect(statusAfterFlush(0, 0, 1)).toBe("dropped");
    expect(statusAfterFlush(2, 1, 1)).toBe("dropped");
    expect(statusAfterFlush(1, 0)).toBe("queued");
    expect(SAVE_MESSAGES.dropped).toBe("Một kết quả không lưu được lên máy chủ.");
  });
  it("saveResult returns dropped when the server rejects for good", async () => {
    const store = memoryStore();
    const send = jest.fn(async () => { throw new ApiError(422, "no"); });
    expect(await saveResult({ store, signedIn: true, userId: "u", send }, { lessonId: "l", clientAttemptId: "a", score: 5, answers: {}, completes: true, mode: "full", passed: true })).toMatchObject({ status: "dropped" });
  });
});

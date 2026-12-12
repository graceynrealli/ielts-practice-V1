import { ApiError } from "@ielts/shared";
import { clientIdFor, isGoogleConfigured } from "../lib/auth";
import { performLogout } from "../lib/logout-flow";
import { GUEST_KEY } from "../lib/local-store";
import { QUEUE_OWNER_KEY } from "../lib/merge-guest";
import { QUEUE_KEY, enqueue } from "../lib/sync-queue";
import { ME_KEY, TOKENS_KEY, createTokenStore, type SecureLike } from "../lib/token-store";
import { memoryStore } from "./helpers";

const secureMemory = (): SecureLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItemAsync: async (k) => data.get(k) ?? null,
    setItemAsync: async (k, v) => { data.set(k, v); },
    deleteItemAsync: async (k) => { data.delete(k); },
  };
};

describe("token store", () => {
  const tokens = { accessToken: "a", refreshToken: "r", expiresIn: 900 };
  it("round-trips tokens, ignores damaged data, clears and notifies on session end", async () => {
    const secure = secureMemory();
    const ts = createTokenStore(secure);
    expect(await ts.readTokens()).toBeNull();
    await ts.writeTokens(tokens);
    await ts.writeMe({ id: "u", email: "e@x.vn", name: "An" });
    expect(await ts.readTokens()).toEqual(tokens);
    const ended = jest.fn();
    ts.onSessionEnded(ended);
    await ts.endSession();
    expect(ended).toHaveBeenCalledTimes(1);
    expect(secure.data.has(TOKENS_KEY) || secure.data.has(ME_KEY)).toBe(false);
    secure.data.set(TOKENS_KEY, "{bad");
    expect(await ts.readTokens()).toBeNull();
  });
});

describe("google config", () => {
  it("is configured per platform only when its client id exists", () => {
    const ids = { android: "a", ios: undefined, web: undefined };
    expect(clientIdFor(ids, "android")).toBe("a");
    expect(isGoogleConfigured(ids, "ios")).toBe(false);
    expect(isGoogleConfigured({ android: undefined, ios: undefined, web: "w" }, "web")).toBe(true);
  });
});

describe("performLogout", () => {
  const setup = async (queued: boolean) => {
    const store = memoryStore({ [GUEST_KEY]: "{}", [QUEUE_OWNER_KEY]: "u1" });
    if (queued) await enqueue(store, { clientAttemptId: "a", attempt: { lessonId: "l", clientAttemptId: "a", score: 1, answers: {} }, progress: null });
    return store;
  };
  const base = (store: ReturnType<typeof memoryStore>) => ({
    store, send: jest.fn(async () => {}), confirmUnsent: jest.fn(async () => true),
    revoke: jest.fn(async () => {}), clearTokens: jest.fn(async () => {}), flushTimeoutMs: 50,
  });

  it("flushes first, revokes, then returns the device to an empty guest", async () => {
    const store = await setup(true);
    const deps = base(store);
    expect(await performLogout(deps)).toBe("done");
    expect(deps.send).toHaveBeenCalled();
    expect(deps.confirmUnsent).not.toHaveBeenCalled();
    expect(deps.clearTokens).toHaveBeenCalled();
    expect([GUEST_KEY, QUEUE_KEY, QUEUE_OWNER_KEY].some((k) => store.data.has(k))).toBe(false);
  });

  it("asks before dropping unsent results and stops when declined", async () => {
    const store = await setup(true);
    const deps = { ...base(store), send: jest.fn(async () => { throw new TypeError("offline"); }), confirmUnsent: jest.fn(async () => false) };
    expect(await performLogout(deps)).toBe("cancelled");
    expect(deps.confirmUnsent).toHaveBeenCalledWith(1);
    expect(deps.revoke).not.toHaveBeenCalled();
    expect(store.data.has(QUEUE_KEY)).toBe(true);
  });

  it("keeps everything when the server cannot be reached", async () => {
    const store = await setup(false);
    const deps = { ...base(store), revoke: jest.fn(async () => { throw new TypeError("offline"); }) };
    expect(await performLogout(deps)).toBe("failed");
    expect(deps.clearTokens).not.toHaveBeenCalled();
    expect(store.data.has(GUEST_KEY)).toBe(true);
  });

  it("treats a permanent 4xx from logout as already signed out", async () => {
    const store = await setup(false);
    const deps = { ...base(store), revoke: jest.fn(async () => { throw new ApiError(400, "bad"); }) };
    expect(await performLogout(deps)).toBe("done");
  });
});

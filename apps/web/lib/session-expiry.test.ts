import { beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_EXPIRED_EVENT } from "./gate";

const me = { id: "u1", email: "a@example.com", name: "A" };

/** A fresh module each time, so the shared session answer of one test does not reach the next. */
const setup = async (statuses: number[], hint: boolean) => {
  const store = new Map<string, string>(hint ? [["ielts-signed-in-hint-v1", "1"]] : []);
  const win = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  });
  const expired = vi.fn();
  win.addEventListener(SESSION_EXPIRED_EVENT, expired);
  vi.stubGlobal("window", win);
  vi.stubGlobal("fetch", vi.fn(async () => {
    const status = statuses.shift()!;
    return new Response(JSON.stringify(status === 200 ? { user: me } : {}), { status });
  }));
  vi.resetModules();
  return { ...(await import("./session")), expired };
};

const storageEvent = (key: string, newValue: string | null) => Object.assign(new Event("storage"), { key, newValue });

describe("onSignedOutElsewhere", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("fires when another tab removes the signed-in hint, until unsubscribed", async () => {
    const { onSignedOutElsewhere } = await setup([], true);
    const gone = vi.fn();
    const stop = onSignedOutElsewhere(gone);
    window.dispatchEvent(storageEvent("something-else", null));
    window.dispatchEvent(storageEvent("ielts-signed-in-hint-v1", "1"));
    expect(gone).not.toHaveBeenCalled();
    window.dispatchEvent(storageEvent("ielts-signed-in-hint-v1", null));
    expect(gone).toHaveBeenCalledTimes(1);
    stop();
    window.dispatchEvent(storageEvent("ielts-signed-in-hint-v1", null));
    expect(gone).toHaveBeenCalledTimes(1);
  });
});

describe("fetchSession on 401", () => {
  beforeEach(() => vi.unstubAllGlobals());

  // Pages no longer reload on navigation, so SessionGuard is not mounted again to notice this.
  it("reports the session as expired when this device was signed in", async () => {
    const { fetchSession, expired } = await setup([401], true);
    await expect(fetchSession()).resolves.toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("says nothing for a visitor who was never signed in", async () => {
    const { fetchSession, expired } = await setup([401], false);
    await expect(fetchSession()).resolves.toBeNull();
    expect(expired).not.toHaveBeenCalled();
  });
});

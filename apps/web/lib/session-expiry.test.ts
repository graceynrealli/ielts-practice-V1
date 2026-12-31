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

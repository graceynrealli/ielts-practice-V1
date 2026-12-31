import { beforeEach, describe, expect, it, vi } from "vitest";

const me = { id: "u1", email: "a@example.com", name: "A" };

/** A fresh module graph each time, so nothing cached in one test reaches the next. Returns the calls made. */
const setup = async (answer: (path: string) => Response | undefined = () => undefined) => {
  const calls: string[] = [];
  const store = new Map<string, string>();
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  }));
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? "GET"} ${url}`);
    const custom = answer(url);
    if (custom) return custom;
    if (url === "/api/session") return Response.json({ user: me });
    return Response.json([]);
  }));
  vi.resetModules();
  const session = await import("./session");
  const course = await import("./course-client");
  const activity = await import("./use-activity");
  const count = (call: string) => calls.filter((c) => c === call).length;
  return { session, course, activity, count };
};

describe("answers from /api/me are shared for a short time", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("asks once for progress, attempts and course progress", async () => {
    const { session, course, count } = await setup();
    await session.fetchProgressStrict();
    await session.loadProgress();
    await session.fetchAttempts(20);
    await session.fetchAttempts(20);
    await course.loadCourseProgress();
    await course.loadCourseProgress();
    expect(count("GET /api/me/progress")).toBe(1);
    expect(count("GET /api/me/attempts?limit=20")).toBe(1);
    expect(count("GET /api/me/course")).toBe(1);
  });

  it("asks again after a write", async () => {
    const { session, count } = await setup();
    await session.fetchProgressStrict();
    await session.putProgressOnline("l1", { status: "in_progress" });
    await session.fetchProgressStrict();
    expect(count("GET /api/me/progress")).toBe(2);
  });

  it("asks again after a course save", async () => {
    const { course, count } = await setup((url) => (url.endsWith("/cards") ? Response.json({ xpAwarded: 1, totalXp: 1 }) : undefined));
    await course.loadCourseProgress();
    await course.saveCourseCards("d-1", 1);
    await course.loadCourseProgress();
    expect(count("GET /api/me/course")).toBe(2);
  });

  // Game results are written through /api/games or by the server; refreshActivity is how they are reported.
  it("asks again after refreshActivity", async () => {
    const { session, activity, count } = await setup();
    await session.fetchAttempts(100);
    activity.refreshActivity();
    await session.fetchAttempts(100);
    expect(count("GET /api/me/attempts?limit=100")).toBe(2);
  });

  it("forgets everything on log-out", async () => {
    const { session, count } = await setup((url) => (url === "/api/auth/logout" ? Response.json({}) : undefined));
    await session.fetchProgressStrict();
    await session.logout();
    await session.fetchProgressStrict();
    expect(count("GET /api/me/progress")).toBe(2);
  });

  it("does not keep a failure", async () => {
    let fail = true;
    const { session, count } = await setup(() => (fail ? new Response("{}", { status: 500 }) : undefined));
    await expect(session.fetchProgressStrict()).rejects.toThrow();
    fail = false;
    await expect(session.fetchProgressStrict()).resolves.toEqual([]);
    expect(count("GET /api/me/progress")).toBe(2);
  });

  it("keeps the shared session when progress loads", async () => {
    const { session, count } = await setup();
    await session.fetchSession();
    await session.loadProgress();
    await session.fetchSession();
    expect(count("GET /api/session")).toBe(1);
  });
});

describe("when the session ends outside this tab's own log-out", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("forgets the account after another tab logs out, even with no screen listening", async () => {
    const { session, count } = await setup();
    await session.fetchSession();
    await session.fetchProgressStrict();
    window.dispatchEvent(Object.assign(new Event("storage"), { key: "ielts-signed-in-hint-v1", newValue: null }));
    await session.fetchSession();
    await session.fetchProgressStrict();
    expect(count("GET /api/session")).toBe(2);
    expect(count("GET /api/me/progress")).toBe(2);
  });

  it("forgets the learner's data when the session check answers 401", async () => {
    let gone = false;
    const { session, count } = await setup((url) => (gone && url === "/api/session" ? new Response("{}", { status: 401 }) : undefined));
    await session.fetchProgressStrict();
    gone = true;
    await session.fetchSession();
    await session.fetchProgressStrict();
    expect(count("GET /api/me/progress")).toBe(2);
  });
});

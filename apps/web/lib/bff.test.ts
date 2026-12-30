import { describe, expect, it, vi } from "vitest";
import {
  ACCESS_COOKIE, REFRESH_COOKIE, callWithSession, clearCookieOps, getSession, isMockEnabled, login, logout,
  meProxyPath, adminProxyPath, gamesProxyPath, parseLoginBody, isAllowedOrigin, readLimitedBody, refreshOnce, MAX_BODY_BYTES, tokenCookieOps, presenceOps, type BffDeps, type CookieOp,
} from "./bff";
import { PRESENCE_COOKIE } from "./gate";

type Call = { url: string; method: string; auth: string | null; body: string | null };

const reply = (status: number, body?: unknown): Response =>
  new Response(status === 204 ? null : JSON.stringify(body ?? {}), { status, headers: { "content-type": "application/json" } });

const fake = (handler: (url: string, call: Call) => Response | Promise<Response>) => {
  const calls: Call[] = [];
  const deps: BffDeps = {
    apiUrl: "http://api.test/",
    secure: true,
    fetch: async (url, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const call: Call = { url: url.replace("http://api.test", ""), method: init?.method ?? "GET", auth: headers["Authorization"] ?? null, body: (init?.body as string | undefined) ?? null };
      calls.push(call);
      return handler(call.url, call);
    },
  };
  return { deps, calls };
};

const tokens = (n: number) => ({ accessToken: `at${n}`, refreshToken: `rt${n}`, expiresIn: 900 });
const me = { id: "u1", email: "a@b.c", name: "An" };

describe("cookies", () => {
  it("sets httpOnly, SameSite=Lax, Secure in production only", () => {
    const [access, refresh] = tokenCookieOps(tokens(1), true);
    expect(access).toMatchObject({ kind: "set", name: ACCESS_COOKIE, value: "at1", options: { httpOnly: true, secure: true, sameSite: "lax", maxAge: 900 } });
    expect(refresh).toMatchObject({ name: REFRESH_COOKIE, value: "rt1" });
    expect(tokenCookieOps(tokens(1), false)[0]?.options.secure).toBe(false);
  });
  it("clears both cookies with maxAge 0", () => {
    expect(clearCookieOps(true).map((o) => [o.kind, o.name, o.options.maxAge])).toEqual([
      ["clear", ACCESS_COOKIE, 0], ["clear", REFRESH_COOKIE, 0],
    ]);
  });
  it("allows mock only with AUTH_MOCK=true in development or test", () => {
    expect(isMockEnabled({ AUTH_MOCK: "true", NODE_ENV: "development" })).toBe(true);
    expect(isMockEnabled({ AUTH_MOCK: "true", NODE_ENV: "test" })).toBe(true);
    expect(isMockEnabled({ AUTH_MOCK: "true", NODE_ENV: "production" })).toBe(false);
    expect(isMockEnabled({ AUTH_MOCK: "false", NODE_ENV: "development" })).toBe(false);
    expect(isMockEnabled({ NODE_ENV: "development" })).toBe(false);
  });
});

describe("callWithSession", () => {
  // The API has already revoked the old refresh token: dropping the new pair would sign the learner out.
  it.each([
    ["no access token", undefined],
    ["an access token answered with 401", "old"],
  ])("keeps the rotated cookies when the API drops the connection after a refresh (%s)", async (name, access) => {
    const { deps } = fake((url, c) => {
      if (url === "/auth/refresh") return reply(200, tokens(2));
      if (c.auth === "Bearer old") return reply(401);
      throw new Error("connection lost");
    });
    const r = await callWithSession(deps, { access, refresh: `rt-lost-${name}` }, { method: "GET", path: "/me" });
    expect(r.status).toBe(503);
    expect(r.ops.map((o) => (o.kind === "set" ? o.value : null))).toEqual(["at2", "rt2"]);
  });

  it("attaches the access token and relays the answer without touching cookies", async () => {
    const { deps, calls } = fake(() => reply(200, [{ ok: 1 }]));
    const r = await callWithSession(deps, { access: "at1", refresh: "rt1" }, { method: "GET", path: "/me/progress" });
    expect(r.status).toBe(200);
    expect(r.ops).toEqual([]);
    expect(calls).toEqual([{ url: "/me/progress", method: "GET", auth: "Bearer at1", body: null }]);
  });

  it("refreshes on 401, retries once and rotates the cookies", async () => {
    const { deps, calls } = fake((url, c) => {
      if (url === "/auth/refresh") return reply(200, tokens(2));
      return c.auth === "Bearer at2" ? reply(200, { done: true }) : reply(401);
    });
    const r = await callWithSession(deps, { access: "at1", refresh: "rt-a" }, { method: "PUT", path: "/me/progress/l1", body: '{"status":"completed"}' });
    expect(r.status).toBe(200);
    expect(r.ops.map((o) => (o.kind === "set" ? o.value : null))).toEqual(["at2", "rt2"]);
    expect(calls.map((c) => c.url)).toEqual(["/me/progress/l1", "/auth/refresh", "/me/progress/l1"]);
    expect(calls[2]?.body).toBe('{"status":"completed"}');
    expect(JSON.parse(calls[1]?.body ?? "{}")).toEqual({ refreshToken: "rt-a" });
  });

  it("retries only once: a second 401 is returned as is", async () => {
    const { deps, calls } = fake((url) => (url === "/auth/refresh" ? reply(200, tokens(2)) : reply(401)));
    const r = await callWithSession(deps, { access: "at1", refresh: "rt-b" }, { method: "GET", path: "/me/x" });
    expect(r.status).toBe(401);
    expect(calls.filter((c) => c.url === "/me/x")).toHaveLength(2);
  });

  it("refreshes first when the access cookie has expired", async () => {
    const { deps, calls } = fake((url) => (url === "/auth/refresh" ? reply(200, tokens(3)) : reply(200, [])));
    const r = await callWithSession(deps, { refresh: "rt-c" }, { method: "GET", path: "/me/progress" });
    expect(r.status).toBe(200);
    expect(calls[0]?.url).toBe("/auth/refresh");
    expect(calls[1]?.auth).toBe("Bearer at3");
    expect(r.ops).toHaveLength(2);
  });

  it("clears cookies when the refresh token is rejected (AC6)", async () => {
    const { deps } = fake((url) => (url === "/auth/refresh" ? reply(401) : reply(401)));
    const r = await callWithSession(deps, { access: "at1", refresh: "rt-d" }, { method: "GET", path: "/me/x" });
    expect(r.status).toBe(401);
    expect(r.ops.every((o) => o.kind === "clear")).toBe(true);
  });

  it("keeps cookies when the refresh fails for a transient reason", async () => {
    const { deps } = fake((url) => (url === "/auth/refresh" ? reply(503) : reply(401)));
    const r = await callWithSession(deps, { access: "at1", refresh: "rt-e" }, { method: "GET", path: "/me/x" });
    expect(r.status).toBe(503);
    expect(r.ops).toEqual([]);
  });

  it("answers 401 without calling the API when there are no cookies", async () => {
    const { deps, calls } = fake(() => reply(200));
    const r = await callWithSession(deps, {}, { method: "GET", path: "/me/x" });
    expect(r.status).toBe(401);
    expect(calls).toEqual([]);
  });

  it("shares one refresh between parallel requests (tokens rotate)", async () => {
    const { deps, calls } = fake((url, c) => {
      if (url === "/auth/refresh") return reply(200, tokens(5));
      return c.auth === "Bearer at5" ? reply(200, {}) : reply(401);
    });
    const session = { access: "old", refresh: "rt-f" };
    const rs = await Promise.all([1, 2, 3].map(() => callWithSession(deps, session, { method: "GET", path: "/me/x" })));
    expect(rs.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(calls.filter((c) => c.url === "/auth/refresh")).toHaveLength(1);
  });

  it("clears the cookies when the retry after a refresh is still 401", async () => {
    const { deps } = fake((url) => (url === "/auth/refresh" ? reply(200, tokens(7)) : reply(401)));
    const r = await callWithSession(deps, { access: "old", refresh: "rt-still401" }, { method: "GET", path: "/me/x" });
    expect(r.status).toBe(401);
    expect(r.ops).toHaveLength(2);
    expect(r.ops.every((o) => o.kind === "clear")).toBe(true);
  });

  it("answers 503 when the API is unreachable", async () => {
    const deps: BffDeps = { apiUrl: "http://api.test", secure: false, fetch: async () => { throw new Error("down"); } };
    const r = await callWithSession(deps, { access: "a", refresh: "r" }, { method: "GET", path: "/me/x" });
    expect(r.status).toBe(503);
  });
});

describe("getSession", () => {
  it("returns {user}", async () => {
    const { deps } = fake(() => reply(200, me));
    const r = await getSession(deps, { access: "at1" });
    expect(r.status).toBe(200);
    expect(JSON.parse(r.body)).toEqual({ user: me });
  });
  it("returns 401 for a guest", async () => {
    const { deps } = fake(() => reply(200, me));
    expect((await getSession(deps, {})).status).toBe(401);
  });
});

describe("getSession with a broken body", () => {
  it("answers 502 and keeps the rotated cookies", async () => {
    const { deps } = fake((url, c) => {
      if (url === "/auth/refresh") return reply(200, tokens(8));
      if (c.auth === "Bearer at8") return new Response("not json", { status: 200 });
      return reply(401);
    });
    const r = await getSession(deps, { access: "old", refresh: "rt-broken" });
    expect(r.status).toBe(502);
    expect(r.ops.map((o) => o.kind)).toEqual(["set", "set"]);
  });
});

describe("isAllowedOrigin", () => {
  it("lets safe methods and missing Origin through", () => {
    expect(isAllowedOrigin("GET", "https://evil.test", "https://a.test")).toBe(true);
    expect(isAllowedOrigin("POST", null, "https://a.test")).toBe(true);
  });
  it("requires a matching Origin on mutations", () => {
    expect(isAllowedOrigin("POST", "https://a.test", "https://a.test")).toBe(true);
    expect(isAllowedOrigin("PUT", "https://evil.test", "https://a.test")).toBe(false);
  });
  it("prefers WEB_ORIGIN when set", () => {
    expect(isAllowedOrigin("POST", "https://web.test", "http://internal:3000", "https://web.test/")).toBe(true);
    expect(isAllowedOrigin("POST", "http://internal:3000", "http://internal:3000", "https://web.test")).toBe(false);
  });
});

describe("readLimitedBody", () => {
  const streamOf = (text: string) => new Response(text).body;
  it("reads small bodies", async () => {
    expect(await readLimitedBody(streamOf("hello"), "5")).toEqual({ ok: true, text: "hello" });
  });
  it("rejects by declared length and by actual size", async () => {
    expect(await readLimitedBody(streamOf("x"), String(MAX_BODY_BYTES + 1))).toEqual({ ok: false });
    expect(await readLimitedBody(streamOf("x".repeat(MAX_BODY_BYTES + 1)), null)).toEqual({ ok: false });
    expect((await readLimitedBody(streamOf("x".repeat(MAX_BODY_BYTES)), null)).ok).toBe(true);
  });
});

describe("login", () => {
  it("exchanges an ID token, sets cookies, returns the user and never the tokens", async () => {
    const { deps, calls } = fake((url) => (url === "/auth/google" ? reply(200, tokens(1)) : reply(200, me)));
    const r = await login(deps, { kind: "google", idToken: "idt" }, false);
    expect(r.status).toBe(200);
    expect(JSON.parse(r.body)).toEqual({ user: me });
    expect(r.body).not.toContain("at1");
    expect(r.ops).toHaveLength(2);
    expect(JSON.parse(calls[0]?.body ?? "{}")).toEqual({ idToken: "idt" });
    expect(calls[1]).toMatchObject({ url: "/me", auth: "Bearer at1" });
  });
  it("maps a rejected ID token to 401 without cookies", async () => {
    const { deps } = fake(() => reply(401));
    const r = await login(deps, { kind: "google", idToken: "bad" }, false);
    expect(r.status).toBe(401);
    expect(r.ops).toEqual([]);
  });
  it("refuses mock login when it is not allowed, without calling the API", async () => {
    const { deps, calls } = fake(() => reply(200, tokens(1)));
    expect((await login(deps, { kind: "mock" }, false)).status).toBe(404);
    expect(calls).toEqual([]);
  });
  it("uses /auth/mock when allowed", async () => {
    const { deps, calls } = fake((url) => (url === "/auth/mock" ? reply(200, tokens(1)) : reply(200, me)));
    expect((await login(deps, { kind: "mock" }, true)).status).toBe(200);
    expect(calls[0]?.url).toBe("/auth/mock");
  });
  it("parses the request body", () => {
    expect(parseLoginBody({ idToken: "x" })).toEqual({ kind: "google", idToken: "x" });
    expect(parseLoginBody({ mock: true })).toEqual({ kind: "mock" });
    expect(parseLoginBody({ idToken: "" })).toBeNull();
    expect(parseLoginBody(null)).toBeNull();
  });
});

describe("logout", () => {
  it("revokes the refresh token and clears cookies", async () => {
    const { deps, calls } = fake(() => reply(204));
    const r = await logout(deps, { access: "at1", refresh: "rt1" });
    expect(r.status).toBe(204);
    expect(r.ops.every((o) => o.kind === "clear")).toBe(true);
    expect(calls[0]).toMatchObject({ url: "/auth/logout", method: "POST" });
    expect(JSON.parse(calls[0]?.body ?? "{}")).toEqual({ refreshToken: "rt1" });
  });
  it("drops the cached refresh result for that token", async () => {
    const { deps, calls } = fake((url) => (url === "/auth/refresh" ? reply(200, tokens(9)) : reply(204)));
    await refreshOnce(deps, "rt-cache");
    await logout(deps, { refresh: "rt-cache" });
    await refreshOnce(deps, "rt-cache");
    expect(calls.filter((c) => c.url === "/auth/refresh")).toHaveLength(2);
  });
  it("still clears cookies when the API is down or there is no cookie", async () => {
    const down: BffDeps = { apiUrl: "http://api.test", secure: true, fetch: async () => { throw new Error("down"); } };
    expect((await logout(down, { refresh: "rt1" })).ops).toHaveLength(2);
    const { deps, calls } = fake(() => reply(204));
    expect((await logout(deps, {})).status).toBe(204);
    expect(calls).toEqual([]);
  });
});

describe("meProxyPath", () => {
  it("builds the API path and keeps the query", () => {
    expect(meProxyPath(["progress", "l 1"], "?a=1")).toBe("/me/progress/l%201?a=1");
  });
  it("rejects empty and dot segments", () => {
    expect(meProxyPath([], "")).toBeNull();
    expect(meProxyPath(["..", "auth"], "")).toBeNull();
    expect(meProxyPath(["a/b"], "")).toBeNull();
  });
});

describe("adminProxyPath", () => {
  it("maps segments to /admin and keeps the query", () => {
    expect(adminProxyPath(["lessons", "a1-05", "versions", "2"], "?x=1")).toBe("/admin/lessons/a1-05/versions/2?x=1");
  });
  it("rejects empty and dot segments so the proxy cannot reach other routes", () => {
    expect(adminProxyPath([], "")).toBeNull();
    expect(adminProxyPath(["..", "me"], "")).toBeNull();
    expect(adminProxyPath(["a/b"], "")).toBeNull();
  });
});

describe("presenceOps (T015-1)", () => {
  const set = (name: string): CookieOp => ({ kind: "set", name, value: "x", options: { httpOnly: true, secure: true, sameSite: "lax", path: "/api", maxAge: 10 } });
  const clear = (name: string): CookieOp => ({ kind: "clear", name, options: { httpOnly: true, secure: true, sameSite: "lax", path: "/api", maxAge: 0 } });

  it("sets the marker at path / when a refresh token is set", () => {
    const [op] = presenceOps([set(ACCESS_COOKIE), set(REFRESH_COOKIE)], true);
    expect(op).toMatchObject({ kind: "set", name: PRESENCE_COOKIE, value: "1", options: { path: "/", httpOnly: true, secure: true } });
  });
  it("clears it when the refresh cookie is cleared", () => {
    expect(presenceOps([clear(ACCESS_COOKIE), clear(REFRESH_COOKIE)], true)).toMatchObject([{ kind: "clear", name: PRESENCE_COOKIE, options: { path: "/", maxAge: 0 } }]);
  });
  it("clears it on any 401, so the gate cannot loop", () => {
    expect(presenceOps([], true, false, 401)).toMatchObject([{ kind: "clear", name: PRESENCE_COOKIE }]);
  });
  it("sets it for an older session once the session is confirmed, and does nothing otherwise", () => {
    expect(presenceOps([], true, true)).toMatchObject([{ kind: "set", name: PRESENCE_COOKIE }]);
    expect(presenceOps([], true)).toEqual([]);
  });
});

describe("password login", () => {
  it("parses a username + password body and ignores Google-shaped ones", () => {
    expect(parseLoginBody({ username: "admin", password: "secret" })).toEqual({ kind: "password", username: "admin", password: "secret" });
    expect(parseLoginBody({ username: "admin" })).toBeNull();
    expect(parseLoginBody({ idToken: "x" })).toEqual({ kind: "google", idToken: "x" });
  });

  it("sends the credentials to /auth/password, sets cookies and answers a wrong password with a bare 401", async () => {
    const ok = fake((url) => (url === "/auth/password" ? reply(200, tokens(1)) : reply(200, me)));
    const r = await login(ok.deps, { kind: "password", username: "admin", password: "pw" }, false);
    expect(r.status).toBe(200);
    expect(r.body).not.toContain("pw");
    expect(JSON.parse(ok.calls[0]?.body ?? "{}")).toEqual({ username: "admin", password: "pw" });
    const bad = fake(() => reply(401, { message: "Tên đăng nhập hoặc mật khẩu không đúng" }));
    const rejected = await login(bad.deps, { kind: "password", username: "admin", password: "no" }, false);
    expect(rejected.status).toBe(401);
    expect(rejected.ops).toHaveLength(0);
  });
});

describe("gamesProxyPath", () => {
  it("maps segments under /games and rejects dot segments", () => {
    expect(gamesProxyPath(["rounds", "abc", "complete"], "")).toBe("/games/rounds/abc/complete");
    expect(gamesProxyPath([], "")).toBeNull();
    expect(gamesProxyPath(["..", "me"], "")).toBeNull();
    expect(gamesProxyPath(["topics"], "")).toBe("/games/topics");
    expect(gamesProxyPath(["duel", "rooms", "join"], "")).toBe("/games/duel/rooms/join");
  });
});

describe("login while the API is waking", () => {
  const google = { kind: "google", idToken: "idt-secret" } as const;

  it.each([502, 503, 504])("answers 503 and logs the upstream %i without the token", async (status) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { deps } = fake(() => reply(status));
    const r = await login(deps, google, false);
    expect(r.status).toBe(503);
    expect(r.ops).toEqual([]);
    expect(log.mock.calls).toEqual([[`[bff] login: /auth/google responded ${status}`]]);
    log.mockRestore();
  });

  it("keeps 502 for any other API failure and logs it", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { deps } = fake((url) => (url === "/auth/google" ? reply(200, tokens(1)) : reply(500)));
    expect((await login(deps, google, false)).status).toBe(502);
    expect(log.mock.calls).toEqual([["[bff] login: /me responded 500"]]);
    log.mockRestore();
  });

  it("logs an unreachable API", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { deps } = fake(() => Promise.reject(new Error("down")));
    expect((await login(deps, google, false)).status).toBe(503);
    expect(log.mock.calls).toEqual([["[bff] login: /auth/google unreachable"]]);
    log.mockRestore();
  });
});

import { PRESENCE_COOKIE } from "./gate";
import { ADMIN_BODY_MAX_BYTES, authTokensSchema, googleLoginSchema, passwordLoginSchema, meSchema, type AuthTokens, type Me } from "@ielts/shared";

/**
 * Pure logic of the thin backend-for-frontend (FEAT-005, AC5-AC8). The browser talks to Next's /api/...;
 * tokens live only in httpOnly cookies and are attached here. Nothing in this file logs a token.
 */

export const ACCESS_COOKIE = "ielts_at";
export const REFRESH_COOKIE = "ielts_rt";
/** Browser-side cap only; the API decides when a refresh token really expires. */
export const REFRESH_COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

export interface CookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
}

export type CookieOp =
  | { kind: "set"; name: string; value: string; options: CookieOptions }
  | { kind: "clear"; name: string; options: CookieOptions };

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface BffDeps {
  fetch: FetchLike;
  /** Base URL of the Nest API, no trailing slash needed. */
  apiUrl: string;
  /** true in production: cookies get the Secure flag. */
  secure: boolean;
}

export interface SessionCookies {
  access?: string | undefined;
  refresh?: string | undefined;
}

export interface BffResult {
  status: number;
  body: string;
  contentType: string | null;
  ops: CookieOp[];
}

const COOKIE_PATH = "/api";

export const cookieOptions = (secure: boolean, maxAge: number): CookieOptions => ({
  httpOnly: true,
  secure,
  sameSite: "lax",
  path: COOKIE_PATH,
  maxAge,
});

export const tokenCookieOps = (tokens: AuthTokens, secure: boolean): CookieOp[] => [
  { kind: "set", name: ACCESS_COOKIE, value: tokens.accessToken, options: cookieOptions(secure, Math.max(1, Math.floor(tokens.expiresIn))) },
  { kind: "set", name: REFRESH_COOKIE, value: tokens.refreshToken, options: cookieOptions(secure, REFRESH_COOKIE_MAX_AGE) },
];

/**
 * The presence cookie (path "/") follows the token cookies: set with a new refresh token, cleared with it.
 * `sessionConfirmed` sets it for an older session that has only the /api cookies (T015-1); a 401 clears it.
 */
export const presenceOps = (ops: readonly CookieOp[], secure: boolean, sessionConfirmed = false, status = 200): CookieOp[] => {
  const rootOptions = (maxAge: number): CookieOptions => ({ ...cookieOptions(secure, maxAge), path: "/" });
  const refresh = ops.find((op) => op.name === REFRESH_COOKIE);
  // A 401 means the session is over, whatever the cookies say: drop the marker so the gate cannot loop.
  if (status === 401 || refresh?.kind === "clear") return [{ kind: "clear", name: PRESENCE_COOKIE, options: rootOptions(0) }];
  if (refresh?.kind === "set" || sessionConfirmed) {
    return [{ kind: "set", name: PRESENCE_COOKIE, value: "1", options: rootOptions(REFRESH_COOKIE_MAX_AGE) }];
  }
  return [];
};

export const clearCookieOps = (secure: boolean): CookieOp[] => [
  { kind: "clear", name: ACCESS_COOKIE, options: cookieOptions(secure, 0) },
  { kind: "clear", name: REFRESH_COOKIE, options: cookieOptions(secure, 0) },
];

/** Mock login works only when AUTH_MOCK=true and the app runs in development or test (AC8). */
export const isMockEnabled = (env: { AUTH_MOCK?: string | undefined; NODE_ENV?: string | undefined }): boolean =>
  env.AUTH_MOCK === "true" && (env.NODE_ENV === "development" || env.NODE_ENV === "test");

const json = (status: number, value: unknown, ops: CookieOp[] = []): BffResult => ({
  status,
  body: JSON.stringify(value),
  contentType: "application/json",
  ops,
});

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

const callApi = async (
  deps: BffDeps,
  path: string,
  init: { method: string; accessToken?: string | undefined; body?: string | undefined; contentType?: string | null | undefined },
): Promise<Response | null> => {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.accessToken) headers["Authorization"] = `Bearer ${init.accessToken}`;
  if (init.body !== undefined) headers["Content-Type"] = init.contentType ?? "application/json";
  const req: RequestInit = { method: init.method, headers };
  if (init.body !== undefined) req.body = init.body;
  try {
    return await deps.fetch(`${trimSlash(deps.apiUrl)}${path}`, req);
  } catch {
    return null; // API unreachable
  }
};

// ---- refresh (single-flight) ------------------------------------------------------------------

type RefreshOutcome =
  | { kind: "ok"; tokens: AuthTokens }
  | { kind: "rejected" } // the API says the refresh token is dead: the session is over
  | { kind: "unavailable" }; // network error, 5xx, 429: keep the cookies and try later

const REFRESH_REJECTED = new Set([400, 401, 403]);
/** Refresh tokens rotate: parallel requests with the same cookie must share one call, and late ones reuse its result. */
const REUSE_MS = 10_000;
const recent = new Map<string, { at: number; promise: Promise<RefreshOutcome> }>();

const doRefresh = async (deps: BffDeps, refreshToken: string): Promise<RefreshOutcome> => {
  const res = await callApi(deps, "/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) });
  if (!res) return { kind: "unavailable" };
  if (REFRESH_REJECTED.has(res.status)) return { kind: "rejected" };
  if (!res.ok) return { kind: "unavailable" };
  const parsed = authTokensSchema.safeParse(await res.json().catch(() => null));
  return parsed.success ? { kind: "ok", tokens: parsed.data } : { kind: "unavailable" };
};

/** Forgets the cached refresh result for a token (called on logout). */
export const forgetRefresh = (refreshToken: string): void => {
  recent.delete(refreshToken);
};

export const refreshOnce = (deps: BffDeps, refreshToken: string, now: number = Date.now()): Promise<RefreshOutcome> => {
  for (const [key, entry] of recent) if (now - entry.at > REUSE_MS) recent.delete(key);
  const existing = recent.get(refreshToken);
  if (existing) return existing.promise;
  const promise = doRefresh(deps, refreshToken);
  recent.set(refreshToken, { at: now, promise });
  // Do not remember failures: a transient error must be retryable right away.
  void promise.then((outcome) => {
    if (outcome.kind !== "ok" && recent.get(refreshToken)?.promise === promise) recent.delete(refreshToken);
  });
  return promise;
};

// ---- authenticated call with one refresh-and-retry -----------------------------------------------

export interface BffRequest {
  method: string;
  /** Path and query on the API, e.g. "/me/progress?x=1". */
  path: string;
  body?: string | undefined;
  contentType?: string | null | undefined;
}

const SESSION_EXPIRED = (secure: boolean): BffResult => json(401, { message: "Session expired" }, clearCookieOps(secure));
const UNAVAILABLE: BffResult = { status: 503, body: JSON.stringify({ message: "Service unavailable" }), contentType: "application/json", ops: [] };

const relay = async (res: Response, ops: CookieOp[]): Promise<BffResult> => ({
  status: res.status,
  body: res.status === 204 || res.status === 205 ? "" : await res.text(),
  contentType: res.headers.get("content-type"),
  ops,
});

/**
 * Calls the API with the cookie's access token. No access token (cookie expired) or a 401: refresh once,
 * rotate the cookies, retry once. A rejected refresh clears the cookies (AC6).
 */
export const callWithSession = async (deps: BffDeps, session: SessionCookies, req: BffRequest): Promise<BffResult> => {
  let access = session.access;
  let ops: CookieOp[] = [];

  const refresh = async (): Promise<BffResult | null> => {
    if (!session.refresh) return SESSION_EXPIRED(deps.secure);
    const outcome = await refreshOnce(deps, session.refresh);
    if (outcome.kind === "rejected") return SESSION_EXPIRED(deps.secure);
    if (outcome.kind === "unavailable") return UNAVAILABLE;
    access = outcome.tokens.accessToken;
    ops = tokenCookieOps(outcome.tokens, deps.secure);
    return null;
  };

  if (!access) {
    if (!session.refresh) return json(401, { message: "Not signed in" });
    const failed = await refresh();
    if (failed) return failed;
  }

  const send = () => callApi(deps, req.path, { method: req.method, accessToken: access, body: req.body, contentType: req.contentType });
  let res = await send();
  // `ops` goes along even on failure: after a refresh the old token is dead, so the new pair must be kept.
  if (!res) return { ...UNAVAILABLE, ops };
  if (res.status === 401 && ops.length === 0) {
    const failed = await refresh();
    if (failed) return failed;
    res = await send();
    if (!res) return { ...UNAVAILABLE, ops };
  }
  // Still 401 with a freshly rotated token: the session is over, drop the cookies.
  if (res.status === 401 && ops.length > 0) return SESSION_EXPIRED(deps.secure);
  return relay(res, ops);
};

// ---- session, login, logout ---------------------------------------------------------------------

/** GET /api/session: {user} or 401 (AC5). */
export const getSession = async (deps: BffDeps, session: SessionCookies): Promise<BffResult> => {
  const result = await callWithSession(deps, session, { method: "GET", path: "/me" });
  if (result.status !== 200) return result;
  let data: unknown;
  try {
    data = JSON.parse(result.body) as unknown;
  } catch {
    return { ...json(502, { message: "Bad response from API" }), ops: result.ops }; // keep rotated cookies
  }
  const user = meSchema.safeParse(data);
  if (!user.success) return { ...json(502, { message: "Bad response from API" }), ops: result.ops };
  return { ...json(200, { user: user.data }), ops: result.ops };
};

export type LoginInput = { kind: "google"; idToken: string } | { kind: "mock" } | { kind: "password"; username: string; password: string };

/** Reads the login request body. Anything else is rejected (null). */
export const parseLoginBody = (raw: unknown): LoginInput | null => {
  if (typeof raw !== "object" || raw === null) return null;
  if ((raw as { mock?: unknown }).mock === true) return { kind: "mock" };
  if ("username" in raw) {
    const password = passwordLoginSchema.safeParse(raw);
    return password.success ? { kind: "password", ...password.data } : null;
  }
  const parsed = googleLoginSchema.safeParse(raw);
  return parsed.success ? { kind: "google", idToken: parsed.data.idToken } : null;
};

const loginRequest = (input: LoginInput): { path: string; body?: string } => {
  if (input.kind === "mock") return { path: "/auth/mock" };
  if (input.kind === "password") return { path: "/auth/password", body: JSON.stringify({ username: input.username, password: input.password }) };
  return { path: "/auth/google", body: JSON.stringify({ idToken: input.idToken }) };
};

/** What a sleeping or restarting API (or the host in front of it) answers. */
const API_NOT_READY = new Set([502, 503, 504]);

/** Logs the API's real answer (path and status only) and tells the browser whether a retry makes sense. */
const loginFailed = (path: string, res: Response | null): BffResult => {
  console.error(`[bff] login: ${path} ${res ? `responded ${res.status}` : "unreachable"}`);
  return !res || API_NOT_READY.has(res.status) ? UNAVAILABLE : json(502, { message: "Login failed" });
};

export const login = async (deps: BffDeps, input: LoginInput, mockAllowed: boolean): Promise<BffResult> => {
  if (input.kind === "mock" && !mockAllowed) return json(404, { message: "Not found" });
  const { path, body } = loginRequest(input);
  const res = await callApi(deps, path, { method: "POST", body });
  if (!res) return loginFailed(path, res);
  if (res.status === 400 || res.status === 401) return json(401, { message: "Login rejected" });
  if (res.status === 404 || res.status === 429) return json(res.status, { message: "Login unavailable" });
  if (!res.ok) return loginFailed(path, res);
  const tokens = authTokensSchema.safeParse(await res.json().catch(() => null));
  if (!tokens.success) return json(502, { message: "Bad response from API" });
  const meRes = await callApi(deps, "/me", { method: "GET", accessToken: tokens.data.accessToken });
  if (!meRes || !meRes.ok) return loginFailed("/me", meRes);
  const me = meSchema.safeParse(await meRes.json().catch(() => null));
  if (!me.success) return json(502, { message: "Bad response from API" });
  const user: Me = me.data;
  return json(200, { user }, tokenCookieOps(tokens.data, deps.secure));
};

/** Revokes the refresh token on the API (best effort) and always clears the cookies (AC7). */
export const logout = async (deps: BffDeps, session: SessionCookies): Promise<BffResult> => {
  if (session.refresh) {
    forgetRefresh(session.refresh);
    await callApi(deps, "/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: session.refresh }) });
  }
  return { status: 204, body: "", contentType: null, ops: clearCookieOps(deps.secure) };
};

/** Path under /api/me/... to the API path. Rejects dot segments so the proxy cannot reach other API routes. */
export const meProxyPath = (segments: readonly string[], search: string): string | null => {
  if (segments.length === 0) return null;
  for (const s of segments) if (s === "" || s === "." || s === ".." || s.includes("/") || s.includes("\\")) return null;
  return `/me/${segments.map(encodeURIComponent).join("/")}${search}`;
};

/** Path under /api/games/... to the API path, with the same dot-segment rule as `meProxyPath`. */
export const gamesProxyPath = (segments: readonly string[], search: string): string | null => {
  if (segments.length === 0) return null;
  for (const s of segments) if (s === "" || s === "." || s === ".." || s.includes("/") || s.includes("\\")) return null;
  return `/games/${segments.map(encodeURIComponent).join("/")}${search}`;
};

/** Path under /api/admin/... to the API path, with the same dot-segment rule as `meProxyPath`. */
export const adminProxyPath = (segments: readonly string[], search: string): string | null => {
  if (segments.length === 0) return null;
  for (const s of segments) if (s === "" || s === "." || s === ".." || s.includes("/") || s.includes("\\")) return null;
  return `/admin/${segments.map(encodeURIComponent).join("/")}${search}`;
};

// ---- CSRF and body limits ------------------------------------------------------------------------

/** Max request body the proxy forwards. */
export const MAX_BODY_BYTES = 64 * 1024;

/** Lesson content is bigger than a progress update, so the admin proxy allows more. */
export const MAX_ADMIN_BODY_BYTES = ADMIN_BODY_MAX_BYTES;

/**
 * Cookie-authenticated mutations must come from our own origin. A missing Origin header (same-site or
 * non-browser client) passes; a present one must equal the request origin or WEB_ORIGIN when set.
 */
export const isAllowedOrigin = (
  method: string,
  origin: string | null,
  requestOrigin: string,
  webOrigin?: string | undefined,
): boolean => {
  if (method === "GET" || method === "HEAD") return true;
  if (origin === null) return true;
  return origin === (webOrigin ? webOrigin.replace(/\/+$/, "") : requestOrigin);
};

export type BodyRead = { ok: true; text: string } | { ok: false };

/** Reads a request body, failing once it exceeds `max` bytes. */
export const readLimitedBody = async (
  stream: ReadableStream<Uint8Array> | null,
  contentLength: string | null,
  max: number = MAX_BODY_BYTES,
): Promise<BodyRead> => {
  const declared = contentLength === null ? NaN : Number(contentLength);
  if (Number.isFinite(declared) && declared > max) return { ok: false };
  if (!stream) return { ok: true, text: "" };
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      return { ok: false };
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(all) };
};

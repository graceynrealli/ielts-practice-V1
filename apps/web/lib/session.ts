"use client";

import {
  ApiError,
  VN_TZ_OFFSET_MINUTES,
  attemptSummarySchema,
  progressEntrySchema,
  statsSchema,
  type AttemptCreate,
  type AttemptSummary,
  type Me,
  type ProgressEntry,
  type ProgressUpdate,
  type Stats,
} from "@ielts/shared";
import { SESSION_EXPIRED_EVENT } from "./gate";
import { forgetAdminPermissions } from "./admin-api";
import { forgetMyData, sharedMyData } from "./me-cache";
import { sendWithWakeRetry, type WakeRetryOptions } from "./login-retry";
import { sharedCall } from "./shared-call";
import type { SyncJob } from "./sync-queue";
import { XP_TOTAL_KEY } from "./xp-total";
import { parseReceipt, type XpReceipt } from "./xp-line";

/**
 * Web session (FEAT-005, AC8): tokens live only in httpOnly cookies set by Next's /api routes.
 * This file never sees a token. The only thing kept in localStorage is a non-secret hint that
 * the learner was signed in, so an offline reload still queues results instead of treating them as guest.
 */
const HINT_KEY = "ielts-signed-in-hint-v1";

const readHint = (): boolean => {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
};

const storeHint = (signedIn: boolean): void => {
  try {
    if (signedIn) window.localStorage.setItem(HINT_KEY, "1");
    else {
      window.localStorage.removeItem(HINT_KEY);
      window.localStorage.removeItem(XP_TOTAL_KEY); // session over: the cached total must not outlive it
    }
  } catch {
    // Storage unavailable: the cookie is still the source of truth.
  }
};

/** Sign-in, sign-out and a 401 change the answer, so the next session check must ask the server again. */
const writeHint = (signedIn: boolean): void => {
  storeHint(signedIn);
  forgetSession();
};

/** Dev only: the Next route answers 404 unless AUTH_MOCK=true and NODE_ENV is development/test. */
export const MOCK_ENABLED = process.env["NEXT_PUBLIC_AUTH_MOCK"] === "true";

const meRequest = async (path: string, init: RequestInit = {}): Promise<Response> => {
  const writes = init.method !== undefined && init.method !== "GET";
  if (writes) forgetMyData();
  const res = await fetch(`/api/me/${path}`, { ...init, credentials: "same-origin", cache: "no-store" }).finally(() => {
    if (writes) forgetMyData(); // again: a read started while this was on its way may hold the old value
  });
  if (res.status === 401) {
    writeHint(false);
    // Session over (T015-1, AC4). Dev with the mock login keeps its own retry and never leaves the page.
    if (!MOCK_ENABLED) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  return res;
};

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const ensureOk = (res: Response, path: string): Response => {
  if (!res.ok) throw new ApiError(res.status, `API /me/${path} responded ${res.status}`);
  return res;
};

/** Seconds a session answer is shared between components. Login, logout and a 401 clear it at once. */
const SESSION_SHARE_MS = 30_000;

const requestSession = async (): Promise<Me | null> => {
  const res = await fetch("/api/session", { credentials: "same-origin", cache: "no-store" });
  if (res.status === 401) {
    const wasSignedIn = readHint();
    storeHint(false);
    forgetAdminPermissions();
    forgetMyData();
    // It ran out between two pages: nothing reloads to notice, so tell SessionGuard.
    if (wasSignedIn && !MOCK_ENABLED) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    return null;
  }
  if (!res.ok) throw new ApiError(res.status, `session responded ${res.status}`);
  const body = (await res.json()) as { user: Me };
  storeHint(true);
  return body.user;
};

const sharedSession = sharedCall(requestSession, SESSION_SHARE_MS);
const forgetSession = (): void => {
  sharedSession.reset();
  forgetAdminPermissions();
  forgetMyData();
};

// Signed in or out in another tab: drop what is shared, whatever screen this tab is on.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event: StorageEvent) => {
    if (event.key === HINT_KEY) forgetSession();
  });
}

/** The signed-in user, or null for a guest. Throws only when the server cannot be reached. One request serves every caller for 30 s. */
export const fetchSession = (): Promise<Me | null> => sharedSession();

/** Calls `onSignedOut` when another tab of this browser ends the session. Returns the unsubscribe. */
export const onSignedOutElsewhere = (onSignedOut: () => void): (() => void) => {
  const listener = (event: StorageEvent) => {
    if (event.key === HINT_KEY && event.newValue === null) onSignedOut();
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};

type LoginWaitOptions = Pick<WakeRetryOptions, "onWaking" | "signal">;

/** Exchange a Google ID token for a session cookie (T005-4 calls this). Returns the user or null when rejected. */
export const loginWithGoogle = async (idToken: string, { onWaking, signal }: LoginWaitOptions = {}): Promise<Me | null> => {
  const send = () => fetch("/api/auth/login", { ...jsonInit("POST", { idToken }), credentials: "same-origin", signal: signal ?? null });
  const res = await sendWithWakeRetry(send, { onWaking, signal });
  if (!res.ok) return null;
  writeHint(true);
  return ((await res.json()) as { user: Me }).user;
};

export type PasswordLoginResult = "ok" | "rejected" | "too-many" | "error";

/** Admin sign-in. The answer for every wrong name or password is the same on purpose ("rejected"). */
export const loginWithPassword = async (username: string, password: string, { onWaking, signal }: LoginWaitOptions = {}): Promise<PasswordLoginResult> => {
  const send = () => fetch("/api/auth/login", { ...jsonInit("POST", { username, password }), credentials: "same-origin", signal: signal ?? null });
  const res = await sendWithWakeRetry(send, { onWaking, signal });
  if (res.ok) {
    writeHint(true);
    return "ok";
  }
  if (res.status === 401 || res.status === 400) return "rejected";
  return res.status === 429 ? "too-many" : "error";
};

export const mockLogin = async (): Promise<boolean> => {
  const res = await fetch("/api/auth/login", { ...jsonInit("POST", { mock: true }), credentials: "same-origin" });
  if (res.ok) writeHint(true);
  return res.ok;
};

/** true only when the server confirmed the cookie is cleared; false on a network error or a non-2xx answer. */
export const logout = async (): Promise<boolean> => {
  try {
    const res = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    if (!res.ok) return false;
    writeHint(false);
    return true;
  } catch {
    return false;
  }
};

export const loadProgress = async (): Promise<ProgressEntry[] | null> => {
  const load = async (): Promise<ProgressEntry[]> => {
    const entries = await fetchProgressStrict();
    storeHint(true); // not writeHint: nothing changed, so the shared answers stay
    return entries;
  };
  try {
    return await load();
  } catch (error) {
    const retry = error instanceof ApiError && error.status === 401 && MOCK_ENABLED && (await mockLogin());
    return retry ? load().catch(() => null) : null;
  }
};

/**
 * Whether the learner is signed in. Callers use it to choose server or device storage.
 * If the server cannot be reached, fall back to the last known state so offline results are queued, not lost.
 */
export const isSignedIn = async (): Promise<boolean> => {
  if (typeof window === "undefined") return false;
  try {
    return (await fetchSession()) !== null;
  } catch {
    return readHint();
  }
};

/** AC13 for a signed-in learner. Best effort: the finished result also completes the lesson. */
export const markStartedOnline = async (lessonId: string): Promise<void> => {
  const update: ProgressUpdate = { status: "in_progress" };
  const path = `progress/${encodeURIComponent(lessonId)}`;
  ensureOk(await meRequest(path, jsonInit("PUT", update)), path);
};

/**
 * AC14: POST /me/attempts (the server ignores a repeated clientAttemptId and returns the receipt it stored),
 * then complete the lesson (and raise the highest level). Returns the XP receipt, or null from an older API.
 */
export const sendSyncJob = async (job: SyncJob): Promise<XpReceipt | null> => {
  const attempt: AttemptCreate = job.attempt;
  const res = ensureOk(await meRequest("attempts", jsonInit("POST", attempt)), "attempts");
  const receipt = parseReceipt(await res.json().catch(() => null));
  if (job.progress) {
    const path = `progress/${encodeURIComponent(job.attempt.lessonId)}`;
    ensureOk(await meRequest(path, jsonInit("PUT", job.progress)), path);
  }
  return receipt;
};

/** Strict version for the merge: any failure throws so the guest data is kept (AC13). */
export const fetchProgressStrict = (): Promise<ProgressEntry[]> =>
  sharedMyData("progress", async () => {
    const res = ensureOk(await meRequest("progress"), "progress");
    const data: unknown = await res.json();
    if (!Array.isArray(data)) throw new ApiError(502, "progress is not a list");
    return data.map((item) => progressEntrySchema.parse(item));
  });

export const putProgressOnline = async (lessonId: string, update: ProgressUpdate): Promise<void> => {
  const path = `progress/${encodeURIComponent(lessonId)}`;
  ensureOk(await meRequest(path, jsonInit("PUT", update)), path);
};

/** Total XP of the signed-in learner, for the merge notice. Throws on any failure. */
export const fetchTotalXp = async (): Promise<number> => {
  const { totalXp } = await fetchStats(VN_TZ_OFFSET_MINUTES);
  if (totalXp === null) throw new ApiError(502, "stats has no totalXp");
  return totalXp;
};

export const postAttemptOnline = async (attempt: AttemptCreate): Promise<void> => {
  ensureOk(await meRequest("attempts", jsonInit("POST", attempt)), "attempts");
};

/** FEAT-007: the newest attempts of the signed-in learner. Throws on any failure so the block shows an error. */
export const fetchAttempts = (limit: number): Promise<AttemptSummary[]> =>
  sharedMyData(`attempts:${limit}`, async () => {
    const res = ensureOk(await meRequest(`attempts?limit=${limit}`), "attempts");
    const data: unknown = await res.json();
    if (!Array.isArray(data)) throw new ApiError(502, "attempts is not a list");
    return data.map((item) => attemptSummarySchema.parse(item));
  });

/** FEAT-007: streak and counters. `tzOffsetMinutes` 420 is Vietnam time. */
export const fetchStats = (tzOffsetMinutes: number): Promise<ActivityStats> =>
  sharedMyData(`stats:${tzOffsetMinutes}`, async () => {
    const res = ensureOk(await meRequest(`stats?tzOffsetMinutes=${tzOffsetMinutes}`), "stats");
    return parseStats(await res.json());
  });

/** Stats where XP can be unknown: an older API sends no `totalXp`, and the schema default (0) must not pass for a real 0. */
export type ActivityStats = Omit<Stats, "totalXp" | "xpByDifficulty"> & {
  totalXp: number | null;
  xpByDifficulty: Stats["xpByDifficulty"] | null;
};

export const parseStats = (raw: unknown): ActivityStats => {
  const stats = statsSchema.parse(raw);
  const known = typeof raw === "object" && raw !== null && typeof (raw as { totalXp?: unknown }).totalXp === "number";
  if (!known || stats.totalXp === undefined) return { ...stats, totalXp: null, xpByDifficulty: null };
  return { ...stats, totalXp: stats.totalXp, xpByDifficulty: stats.xpByDifficulty ?? null };
};

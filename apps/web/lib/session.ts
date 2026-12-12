"use client";

import { createApiClient, type AuthTokens, type ProgressEntry } from "@ielts/shared";
import { API_URL } from "./api";
import type { SyncJob } from "./sync-queue";

// Dev-only mock session. Real Google login must not keep tokens in localStorage (XSS-readable): use httpOnly cookies or memory.
const STORAGE_KEY = "ielts-session-v1";

const readTokens = (): AuthTokens | null => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthTokens;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

/** Dev only: the API answers 404 here unless AUTH_MOCK=true. Replace with Google sign-in later. */
const mockLogin = async (): Promise<AuthTokens | null> => {
  const res = await fetch(`${API_URL}/auth/mock`, { method: "POST" });
  if (!res.ok) return null;
  const tokens = (await res.json()) as AuthTokens;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  return tokens;
};

export const loadProgress = async (): Promise<ProgressEntry[] | null> => {
  const fetchWith = (tokens: AuthTokens) =>
    fetch(`${API_URL}/me/progress`, { headers: { Authorization: `Bearer ${tokens.accessToken}` } });

  const stored = readTokens();
  let res = stored ? await fetchWith(stored) : null;
  if (!res || res.status === 401) {
    const fresh = await mockLogin();
    if (!fresh) return null;
    res = await fetchWith(fresh);
  }
  return res.ok ? ((await res.json()) as ProgressEntry[]) : null;
};

/**
 * The only place that knows where the access token lives. FEAT-005 replaces this body
 * (real Google login, no token in localStorage); callers must keep using this function.
 */
export const getAccessToken = async (): Promise<string | null> => {
  if (typeof window === "undefined") return null;
  return readTokens()?.accessToken ?? null;
};

const client = createApiClient({
  baseUrl: API_URL,
  getTokens: async () => {
    const accessToken = await getAccessToken();
    if (!accessToken) return null;
    return { accessToken, refreshToken: readTokens()?.refreshToken ?? "", expiresIn: 0 };
  },
  onTokens: (tokens) => {
    if (tokens) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    else window.localStorage.removeItem(STORAGE_KEY);
  },
});

/** AC13 for a signed-in learner. Best effort: the finished result also completes the lesson. */
export const markStartedOnline = async (lessonId: string): Promise<void> => {
  await client.putProgress(lessonId, { status: "in_progress" });
};

/** AC14: POST /me/attempts (the server ignores a repeated clientAttemptId), then complete the lesson. */
export const sendSyncJob = async (job: SyncJob): Promise<void> => {
  await client.postAttempt(job.attempt);
  if (job.progress) await client.putProgress(job.attempt.lessonId, job.progress);
};

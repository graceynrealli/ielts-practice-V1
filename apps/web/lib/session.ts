"use client";

import type { AuthTokens, ProgressEntry } from "@ielts/shared";
import { API_URL } from "./api";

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

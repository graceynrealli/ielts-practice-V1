import { ApiError, authTokensSchema, type AttemptCreated, type AuthTokens, type Me } from "@ielts/shared";
import { Platform } from "react-native";
import { API_URL, api } from "./api";
import type { MergeApi } from "./merge-guest";
import type { SyncJob } from "./sync-queue";
import { tokenStore } from "./token-store";

export interface GoogleClientIds {
  android: string | undefined;
  ios: string | undefined;
  web: string | undefined;
}

const clean = (value: string | undefined): string | undefined => (value && value.trim() ? value.trim() : undefined);

/** EXPO_PUBLIC_* must be read with literal names so Metro can inline them. */
export const googleClientIds = (): GoogleClientIds => ({
  android: clean(process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID),
  ios: clean(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID),
  web: clean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID),
});

/** The client id this platform needs (null = not configured). */
export const clientIdFor = (ids: GoogleClientIds, os: string): string | null =>
  (os === "android" ? ids.android : os === "ios" ? ids.ios : ids.web) ?? null;

export const isGoogleConfigured = (ids: GoogleClientIds = googleClientIds(), os: string = Platform.OS): boolean =>
  clientIdFor(ids, os) !== null;

export const GOOGLE_NOT_CONFIGURED_MESSAGE =
  "Chưa cấu hình đăng nhập Google (dành cho người phát triển): đặt EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID, EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID hoặc EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID trong .env rồi chạy lại app.";
export const LOGIN_FAILED_MESSAGE = "Đăng nhập không thành công. Hãy thử lại.";
export const LOGIN_OFFLINE_MESSAGE = "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.";

/** Dev only: needs the API to run with AUTH_MOCK=true (POST /auth/mock answers 404 otherwise). */
export const MOCK_ENABLED = __DEV__ && process.env.EXPO_PUBLIC_AUTH_MOCK === "true";

/** Stores the tokens, then loads and caches the profile. Throws when the server refuses or cannot be reached. */
const finishLogin = async (tokens: AuthTokens): Promise<Me> => {
  await tokenStore.writeTokens(tokens);
  try {
    const me = await api.getMe();
    await tokenStore.writeMe(me);
    return me;
  } catch (error) {
    await tokenStore.clear();
    throw error;
  }
};

/** Google ID token -> POST /auth/google -> session. */
export const loginWithGoogleIdToken = async (idToken: string): Promise<Me> => finishLogin(await api.loginWithGoogle(idToken));

export const loginWithMock = async (): Promise<Me> => {
  if (!__DEV__) throw new ApiError(403, "Mock login is only available in development builds");
  const res = await fetch(`${API_URL.replace(/\/+$/, "")}/auth/mock`, { method: "POST", headers: { Accept: "application/json" } });
  if (!res.ok) throw new ApiError(res.status, `API /auth/mock responded ${res.status}`);
  return finishLogin(authTokensSchema.parse(await res.json()));
};

export const loginErrorMessage = (error: unknown): string =>
  error instanceof ApiError ? LOGIN_FAILED_MESSAGE : LOGIN_OFFLINE_MESSAGE;

/**
 * The signed-in user when the app opens, or null for a guest.
 * Offline with saved tokens: use the cached profile so results keep queueing for the account.
 */
export const restoreSession = async (): Promise<Me | null> => {
  const tokens = await tokenStore.readTokens();
  if (!tokens) return null;
  try {
    const me = await api.getMe();
    await tokenStore.writeMe(me);
    return me;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 401 || error.status === 403)) {
      await tokenStore.endSession(); // the server no longer accepts this session; other 4xx keep it
      return null;
    }
    return tokenStore.readMe();
  }
};

/** POST /auth/logout with the refresh token (idempotent on the server). No tokens: nothing to revoke. */
export const revokeSession = async (): Promise<void> => {
  const tokens = await tokenStore.readTokens();
  if (tokens) await api.logout(tokens.refreshToken);
};

export const mergeApi: MergeApi = {
  fetchProgress: () => api.getProgress(),
  putProgress: async (lessonId, update) => {
    const result = await api.putProgress(lessonId, update);
    return { xpAwarded: result.xpAwarded };
  },
  postAttempt: async (attempt) => {
    await api.postAttempt(attempt);
  },
};

/** POST /me/attempts (the server ignores a repeated clientAttemptId), then complete the lesson. Returns the server's answer (XP). */
export const sendSyncJob = async (job: SyncJob): Promise<AttemptCreated> => {
  const created = await api.postAttempt(job.attempt);
  if (job.progress) await api.putProgress(job.attempt.lessonId, job.progress);
  return created;
};

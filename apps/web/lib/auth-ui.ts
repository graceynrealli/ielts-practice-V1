/** Pure logic for the sign-in menu (FEAT-005 AC1-AC3). Kept free of React and the DOM so it can be unit tested. */

export type AuthMode = "google" | "mock" | "unavailable";

export const LOGIN_ERROR_MESSAGE = "Không đăng nhập được. Bạn thử lại nhé.";
export const LOGIN_WAKING_MESSAGE = "Máy chủ đang thức dậy, bạn đợi khoảng 1 phút nhé.";

export const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

/** Google when a client id exists; the dev mock only when there is no client id; otherwise nothing to show. */
export const decideAuthMode = (clientId: string | undefined, mockEnabled: boolean): AuthMode => {
  if (clientId && clientId.trim() !== "") return "google";
  return mockEnabled ? "mock" : "unavailable";
};

/** The ID token from a Google Identity Services callback, or null when it is missing (cancelled or failed). */
export const extractCredential = (response: unknown): string | null => {
  if (typeof response !== "object" || response === null) return null;
  const credential = (response as { credential?: unknown }).credential;
  return typeof credential === "string" && credential !== "" ? credential : null;
};

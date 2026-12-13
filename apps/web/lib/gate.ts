/**
 * Login gate (FEAT-015 T015-1). Pure rules shared by the Next middleware and the client guard.
 * The gate is UX only: the API still checks the token on every data call.
 */

/** Non-secret "a session exists" marker. httpOnly, path "/" so the middleware can see it (the token cookies live under /api). */
export const PRESENCE_COOKIE = "ielts_s";

/** Pages a signed-out visitor may open. Everything else needs a session. */
export const PUBLIC_PATHS: readonly string[] = ["/welcome", "/privacy"];

/** Fired on window when an API call answered 401 and the session is over. */
export const SESSION_EXPIRED_EVENT = "ielts:session-expired";

export const WELCOME_PATH = "/welcome";
export const HOME_PATH = "/roadmap";

export const isPublicPath = (pathname: string): boolean =>
  PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/** Where to send the visitor, or null to let the request through. */
export const gateRedirect = (pathname: string, hasSession: boolean): string | null => {
  if (hasSession) return pathname === WELCOME_PATH ? HOME_PATH : null;
  return isPublicPath(pathname) ? null : WELCOME_PATH;
};

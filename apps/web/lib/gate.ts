/**
 * Login gate (FEAT-015 T015-1). Pure rules shared by the Next middleware and the client guard.
 * The gate is UX only: the API still checks the token on every data call.
 */

/** Non-secret "a session exists" marker. httpOnly, path "/" so the middleware can see it (the token cookies live under /api). */
export const PRESENCE_COOKIE = "ielts_s";

/** Pages a signed-out visitor may open. Everything else needs a session. */
export const PUBLIC_PATHS: readonly string[] = ["/welcome", "/privacy", "/admin/login"];

/** Fired on window when an API call answered 401 and the session is over. */
export const SESSION_EXPIRED_EVENT = "ielts:session-expired";

export const WELCOME_PATH = "/welcome";
/** Admin sign-in (Google or username + password); a signed-out visitor to /admin lands here, not on the learner welcome. */
export const ADMIN_LOGIN_PATH = "/admin/login";
export const ADMIN_HOME_PATH = "/admin";

const isAdminPath = (pathname: string): boolean => pathname === ADMIN_HOME_PATH || pathname.startsWith(`${ADMIN_HOME_PATH}/`);
export const HOME_PATH = "/roadmap";

export const isPublicPath = (pathname: string): boolean =>
  PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/** The duel page. An invite link to it carries the room code, which must survive the sign-in (FEAT-024). */
export const DUEL_PATH = "/games/ghepchu/duel";

const ROOM_CODE = /^[A-Z2-9]{6}$/;

/**
 * The only address the sign-in may send someone back to: the duel page, rebuilt from its room code alone, so it cannot
 * redirect anywhere else. Extra parameters (Messenger adds fbclid) are dropped. Null for any other address.
 */
const returnableDuel = (address: string): string | null => {
  const [pathname, ...query] = address.split("?");
  if (pathname !== DUEL_PATH) return null;
  const code = new URLSearchParams(query.join("?")).get("code")?.toUpperCase() ?? "";
  return ROOM_CODE.test(code) ? `${DUEL_PATH}?code=${code}` : DUEL_PATH;
};

/** Where to go once signed in, from the /welcome query string. */
export const returnPath = (search: string): string => {
  const next = new URLSearchParams(search).get("next");
  return (next && returnableDuel(next)) || HOME_PATH;
};

/** The /welcome address for a visitor who has to sign in before seeing this page. */
export const welcomeHref = (pathname: string, search: string): string => {
  const next = returnableDuel(`${pathname}${search}`);
  return next ? `${WELCOME_PATH}?next=${encodeURIComponent(next)}` : WELCOME_PATH;
};

/** Where to send the visitor, or null to let the request through. */
export const gateRedirect = (pathname: string, hasSession: boolean, search = ""): string | null => {
  if (hasSession) return pathname === WELCOME_PATH ? returnPath(search) : null;
  if (isPublicPath(pathname)) return null;
  return isAdminPath(pathname) ? ADMIN_LOGIN_PATH : welcomeHref(pathname, search);
};

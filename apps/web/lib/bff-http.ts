import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "./api";
import { ACCESS_COOKIE, REFRESH_COOKIE, isAllowedOrigin, type BffDeps, type BffResult, type SessionCookies } from "./bff";

/** Server-only glue between route handlers and the pure logic in bff.ts. */
export const bffDeps = (): BffDeps => ({
  fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
  apiUrl: process.env["API_URL"] ?? API_URL,
  secure: process.env.NODE_ENV === "production",
});

export const sessionOf = (req: NextRequest): SessionCookies => ({
  access: req.cookies.get(ACCESS_COOKIE)?.value,
  refresh: req.cookies.get(REFRESH_COOKIE)?.value,
});

export const toResponse = (result: BffResult): NextResponse => {
  const noBody = result.status === 204 || result.status === 205;
  const res = new NextResponse(noBody ? null : result.body, { status: result.status });
  if (!noBody && result.contentType) res.headers.set("Content-Type", result.contentType);
  res.headers.set("Cache-Control", "no-store");
  for (const op of result.ops) {
    if (op.kind === "set") res.cookies.set(op.name, op.value, op.options);
    else res.cookies.set(op.name, "", op.options);
  }
  return res;
};

/** CSRF guard for cookie-authenticated mutations: a 403 response, or null when the request may proceed. */
export const csrfGuard = (req: NextRequest): NextResponse | null =>
  isAllowedOrigin(req.method, req.headers.get("origin"), req.nextUrl.origin, process.env["WEB_ORIGIN"])
    ? null
    : NextResponse.json({ message: "Forbidden" }, { status: 403 });

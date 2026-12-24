import { NextResponse, type NextRequest } from "next/server";
import { PRESENCE_COOKIE, gateRedirect } from "./lib/gate";

export const middleware = (req: NextRequest) => {
  const target = gateRedirect(req.nextUrl.pathname, req.cookies.has(PRESENCE_COOKIE), req.nextUrl.search);
  if (!target) return NextResponse.next();
  const url = req.nextUrl.clone();
  const [pathname = target, query] = target.split("?");
  url.pathname = pathname;
  url.search = query ? `?${query}` : "";
  return NextResponse.redirect(url);
};

/** Pages only: not /api, Next internals or files with an extension (icons, sounds, images). */
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };

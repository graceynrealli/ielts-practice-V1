import { NextResponse, type NextRequest } from "next/server";
import { isMockEnabled, login, parseLoginBody } from "../../../../lib/bff";
import { bffDeps, csrfGuard, toResponse } from "../../../../lib/bff-http";

export const dynamic = "force-dynamic";

/** Body: { idToken } from Google Identity Services, or { mock: true } in dev/test with AUTH_MOCK=true. */
export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  const input = parseLoginBody(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ message: "Bad request" }, { status: 400 });
  const mockAllowed = isMockEnabled({ AUTH_MOCK: process.env["AUTH_MOCK"], NODE_ENV: process.env.NODE_ENV });
  return toResponse(await login(bffDeps(), input, mockAllowed));
}

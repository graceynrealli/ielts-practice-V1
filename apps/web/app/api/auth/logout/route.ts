import type { NextRequest } from "next/server";
import { logout } from "../../../../lib/bff";
import { bffDeps, csrfGuard, sessionOf, toResponse } from "../../../../lib/bff-http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  return toResponse(await logout(bffDeps(), sessionOf(req)));
}

import type { NextRequest } from "next/server";
import { logout } from "../../../../lib/bff";
import { bffDeps, sessionOf, toResponse } from "../../../../lib/bff-http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return toResponse(await logout(bffDeps(), sessionOf(req)));
}

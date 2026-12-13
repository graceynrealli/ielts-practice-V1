import type { NextRequest } from "next/server";
import { getSession } from "../../../lib/bff";
import { bffDeps, sessionOf, toResponse } from "../../../lib/bff-http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return toResponse(await getSession(bffDeps(), sessionOf(req)), { confirmSession: true });
}

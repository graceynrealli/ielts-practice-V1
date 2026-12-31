import { NextResponse, type NextRequest } from "next/server";
import { adminProxyPath, callWithSession, MAX_ADMIN_BODY_BYTES, readLimitedBody } from "../../../../lib/bff";
import { bffDeps, csrfGuard, sessionOf, toResponse } from "../../../../lib/bff-http";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

/** Forwards the signed-in user's admin calls to the API; the API decides what their roles allow. */
const handle = async (req: NextRequest, ctx: Ctx) => {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  const { path } = await ctx.params;
  const apiPath = adminProxyPath(path, req.nextUrl.search);
  if (!apiPath) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  let body: string | undefined;
  if (hasBody) {
    const read = await readLimitedBody(req.body, req.headers.get("content-length"), MAX_ADMIN_BODY_BYTES);
    if (!read.ok) return NextResponse.json({ message: "Payload too large" }, { status: 413 });
    body = read.text;
  }
  return toResponse(
    await callWithSession(bffDeps(), sessionOf(req), {
      method: req.method,
      path: apiPath,
      body: body === "" ? undefined : body,
      contentType: req.headers.get("content-type"),
    }),
  );
};

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;

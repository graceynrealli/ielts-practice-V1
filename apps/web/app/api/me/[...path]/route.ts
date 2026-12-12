import { NextResponse, type NextRequest } from "next/server";
import { callWithSession, meProxyPath } from "../../../../lib/bff";
import { bffDeps, sessionOf, toResponse } from "../../../../lib/bff-http";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

const handle = async (req: NextRequest, ctx: Ctx) => {
  const { path } = await ctx.params;
  const apiPath = meProxyPath(path, req.nextUrl.search);
  if (!apiPath) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const body = hasBody ? await req.text() : undefined;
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

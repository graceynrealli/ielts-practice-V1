import { API_URL } from "../../../lib/api";

export const dynamic = "force-dynamic";

/** Public (no cookie, no token): forwards `GET /xp-config`. A 404 from an API that is not updated yet is passed on as 404. */
export async function GET() {
  try {
    const res = await fetch(`${API_URL}/xp-config`, { cache: "no-store" });
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: {
        "Content-Type": "application/json",
        ...(res.ok ? { "Cache-Control": "public, max-age=30" } : {}),
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "unavailable" }), { status: 502, headers: { "Content-Type": "application/json" } });
  }
}

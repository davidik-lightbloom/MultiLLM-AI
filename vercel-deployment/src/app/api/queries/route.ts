import { NextRequest, NextResponse } from "next/server";
import { listQueries } from "@/lib/supabase/services";
import { resolveCallerTenant } from "@/lib/callerAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimiter";
import { isDemoMode } from "@/lib/demoMode";
import { parseLimit, parseOffset, parseSearch } from "@/lib/queryHistory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/queries?limit=20&offset=0&q=term
//
// A page of the caller's saved queries, newest first. Returns summaries only
// (no answer, candidates or sources) -- fetch one in full with
// GET /api/queries/{id}. Reads cost no credits.
export async function GET(req: NextRequest) {
  // Demo mode has no real session or history; an empty list keeps the page
  // working rather than erroring (same approach as /api/analytics).
  if (isDemoMode()) {
    return NextResponse.json({ queries: [], has_more: false });
  }

  const caller = await resolveCallerTenant(req);
  if (!caller) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // API-key callers are rate limited per key at their tier. Signed-in
  // dashboard users reading their own history are not: a paging UI would burn
  // through a free-tier per-minute budget meant for ensemble queries.
  if (caller.apiKey) {
    const limit = await checkRateLimit({
      ip: getClientIp(req),
      identityKey: `key:${caller.apiKey.keyId}`,
      tier: caller.apiKey.tier,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please slow down." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }
  }

  const params = req.nextUrl.searchParams;
  const { items, hasMore } = await listQueries(caller.tenantId, {
    limit: parseLimit(params.get("limit")),
    offset: parseOffset(params.get("offset")),
    search: parseSearch(params.get("q")),
  });

  return NextResponse.json({ queries: items, has_more: hasMore });
}

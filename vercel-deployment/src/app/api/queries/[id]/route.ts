import { NextRequest, NextResponse } from "next/server";
import { getQueryById } from "@/lib/supabase/services";
import { resolveCallerTenant } from "@/lib/callerAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimiter";
import { isDemoMode } from "@/lib/demoMode";
import { isUuid } from "@/lib/queryHistory";
import { shareLinksEnabled } from "@/lib/shareLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/queries/{id}
//
// One saved query in full: the prompt, the merged answer, every model's
// candidate with its scores, and the retrieved sources. {id} is the
// `query_id` returned by POST /api/query (also the x-multillm-query-id
// header). Only the caller's own tenant can read it.
//
// What is NOT stored, and so not returned: provider failures and the routing
// decision. Those are only in the live response.
export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  if (isDemoMode()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const caller = await resolveCallerTenant(req);
  if (!caller) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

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

  const { id } = await props.params;
  // A malformed id is just "not found": no need to tell a prober apart from
  // someone who mistyped, and it keeps garbage out of the database query.
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // The tenant filter is inside the lookup, so another tenant's id and a
  // nonexistent id are indistinguishable: both 404.
  const row = await getQueryById(caller.tenantId, id);
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: row.id,
    prompt: row.prompt,
    answer: row.answer,
    created_at: row.created_at,
    project_id: row.project_id,
    metrics: {
      accuracy: row.confidence_score,
      latency_s: row.latency_ms / 1000,
      carbon_saved_g: row.carbon_saved,
      emissions_g: row.emissions,
      estimated_cost_usd: row.estimated_cost_usd,
    },
    top_provider: row.top_provider,
    candidates: row.candidates ?? [],
    sources: row.sources ?? [],
    // Only when sharing is switched on: the token of the public link, or null
    // if the query is not shared. It is the owner's own query, so they may see it.
    ...(shareLinksEnabled() ? { share_token: row.share_token ?? null } : {}),
  });
}

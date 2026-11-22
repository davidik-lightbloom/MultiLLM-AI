import { NextRequest, NextResponse } from "next/server";
import { createQueryShare, revokeQueryShare, type ShareOutcome } from "@/lib/supabase/services";
import { resolveCallerTenant, type CallerTenant } from "@/lib/callerAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimiter";
import { isDemoMode } from "@/lib/demoMode";
import { isUuid } from "@/lib/queryHistory";
import { generateShareToken, shareLinksEnabled, sharePath } from "@/lib/shareLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST   /api/queries/{id}/share   make the query's prompt and answer readable
//                                  by anyone with the link; returns the token.
// DELETE /api/queries/{id}/share   stop sharing; the link dies immediately.
//
// Off unless NEXT_PUBLIC_SHARE_LINKS=1 (the feature needs a database column;
// see db/migrations/20261122_query_share_token.sql). Anyone on the tenant can
// share the tenant's queries, the same reach they already have to read them.

const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });

function outcomeToResponse(outcome: ShareOutcome, onOk: (token: string | null) => NextResponse) {
  if (outcome.ok) return onOk(outcome.token);
  switch (outcome.reason) {
    case "not_found":
      return notFound();
    case "unavailable":
      return NextResponse.json(
        { error: "Sharing isn't available yet.", code: "SHARING_UNAVAILABLE" },
        { status: 503 }
      );
    default:
      return NextResponse.json({ error: "Couldn't update sharing. Please try again." }, { status: 500 });
  }
}

// Either a response to return as-is (the request was refused), or the checked
// caller and query id to act on.
type Gate = { response: NextResponse } | { response?: undefined; caller: CallerTenant; id: string };

async function gate(req: NextRequest, props: { params: Promise<{ id: string }> }): Promise<Gate> {
  // Demo mode has no database (the client is a mock), so refuse before it is reached.
  if (isDemoMode() || !shareLinksEnabled()) return { response: notFound() };

  const caller = await resolveCallerTenant(req);
  if (!caller) {
    return { response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }

  if (caller.apiKey) {
    const limit = await checkRateLimit({
      ip: getClientIp(req),
      identityKey: `key:${caller.apiKey.keyId}`,
      tier: caller.apiKey.tier,
    });
    if (!limit.allowed) {
      return {
        response: NextResponse.json(
          { error: "Rate limit exceeded. Please slow down." },
          { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
        ),
      };
    }
  }

  const { id } = await props.params;
  if (!isUuid(id)) return { response: notFound() };
  return { caller, id };
}

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const g = await gate(req, props);
  if (g.response) return g.response;

  const outcome = await createQueryShare(g.caller.tenantId, g.id, generateShareToken());
  return outcomeToResponse(outcome, (token) =>
    token
      ? NextResponse.json({ token, path: sharePath(token) }, { headers: { "Cache-Control": "no-store" } })
      : NextResponse.json({ error: "Couldn't update sharing. Please try again." }, { status: 500 })
  );
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const g = await gate(req, props);
  if (g.response) return g.response;

  const outcome = await revokeQueryShare(g.caller.tenantId, g.id);
  return outcomeToResponse(outcome, () => NextResponse.json({ shared: false }, { headers: { "Cache-Control": "no-store" } }));
}

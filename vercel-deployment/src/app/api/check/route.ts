import { NextRequest, NextResponse } from "next/server";
import { getProfile, getApiKeys, recordQueryError } from "@/lib/supabase/services";
import { authenticateApiKey } from "@/lib/apiKeyAuth";
import { getAuthenticatedUserId } from "@/lib/supabase/serverAuth";
import { getTeamContext } from "@/lib/supabase/team";
import { checkRateLimit, getClientIp, type Tier } from "@/lib/rateLimiter";
import { BackendNotConfiguredError } from "@/lib/backendConfig";
import { loadUserProviderKeys } from "@/lib/userProviderKeys";
import { validateCheckInput } from "@/lib/check";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Check mode: paste a draft (and, optionally, the sources it relies on) and get
// it verified claim by claim. Like /api/query it runs only on the caller's own
// provider keys (BYOK), and it makes fewer provider calls (1 to pull out the
// claims plus 2-3 verifiers, against 5 or more for a Fast council).
//
// Nothing about a check is saved: no row in `queries`, no cache entry. The draft
// is the customer's work product, so it passes through and is gone.
//
// Auth, rate limits, account checks and the BYOK key requirement follow
// /api/query step for step; see that route for the reasoning behind each.

const PYTHON_ENSEMBLE_URL = process.env.PYTHON_ENSEMBLE_INTERNAL_URL || "http://localhost:8000";

function jsonError(status: number, error: string, code: string, requestId: string, extra: Record<string, string> = {}) {
  return NextResponse.json({ error, code, request_id: requestId }, { status, headers: { "x-request-id": requestId, ...extra } });
}

async function handlePost(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  const apiKeyAuth = await authenticateApiKey(req);
  const sessionUserId = apiKeyAuth ? null : await getAuthenticatedUserId();
  const tenantId = sessionUserId ? (await getTeamContext(sessionUserId)).tenantId : null;
  const userId = apiKeyAuth?.userId || tenantId || sessionUserId || "";

  const body = await req.json().catch(() => null);
  const input = validateCheckInput(body);
  if (!input.ok) return jsonError(400, input.error, "INVALID_REQUEST", requestId);

  const profile = userId ? await getProfile(userId) : null;
  const tier: Tier = (apiKeyAuth?.tier as Tier) || (profile?.plan as Tier) || "free";
  const identityKey = apiKeyAuth ? `key:${apiKeyAuth.keyId}` : userId ? `user:${userId}` : undefined;

  const rateLimit = await checkRateLimit({ ip: getClientIp(req), identityKey, tier });
  if (!rateLimit.allowed) {
    const message =
      rateLimit.reason === "anon_daily_cap"
        ? "MultiLLM's free anonymous demo has hit its query limit for today. Sign up for a free account to keep going."
        : "Rate limit exceeded. Please slow down.";
    return jsonError(429, message, rateLimit.reason ?? "rate_limited", requestId, { "Retry-After": String(rateLimit.retryAfterSeconds) });
  }

  if (profile && profile.is_active === false) return jsonError(403, "This account has been deactivated.", "ACCOUNT_DEACTIVATED", requestId);

  // BYOK: a check always runs on the caller's own provider keys.
  const ownKeyRows = userId ? await getApiKeys(userId) : [];
  const hasOwnKeys = ownKeyRows.length > 0;
  if (!hasOwnKeys) {
    const message = userId
      ? "Your account runs on your own provider keys. Add at least one in Dashboard, Provider Keys, then try again."
      : "Checks require your own provider keys. Sign up and add at least one provider key.";
    return jsonError(402, message, "NO_PROVIDER_KEYS", requestId);
  }

  const providerKeys = hasOwnKeys ? await loadUserProviderKeys(userId, ownKeyRows) : null;
  const { value } = input;

  let response: Response;
  try {
    response = await fetch(`${PYTHON_ENSEMBLE_URL}/api/check`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-secret": process.env.INTERNAL_API_SECRET || "",
        "x-request-id": requestId,
      },
      body: JSON.stringify({
        draft: value.draft,
        sources: value.sources,
        ...(value.verifiers ? { verifiers: value.verifiers } : {}),
        ...(value.privacyRedaction !== undefined ? { privacy_redaction: value.privacyRedaction } : {}),
        ...(providerKeys ? { provider_keys: providerKeys } : {}),
        key_policy: "byok_only",
      }),
      signal: AbortSignal.timeout(58000),
    });
  } catch (err) {
    console.warn("Check backend unreachable:", err);
    if (userId) recordQueryError(userId, "ensemble_unavailable").catch(() => {});
    return jsonError(503, "The checking backend is temporarily unavailable. Please try again shortly.", "ENSEMBLE_UNAVAILABLE", requestId, { "Retry-After": "30" });
  }

  if (response.status === 400) {
    const detail = await response.json().catch(() => null);
    const message = typeof detail?.detail === "string" ? detail.detail : "The request was rejected.";
    // The engine words a missing-key situation like our own code does.
    const code = message.startsWith("PROVIDER_KEY_REQUIRED") ? "PROVIDER_KEY_REQUIRED" : "INVALID_REQUEST";
    return jsonError(400, code === "PROVIDER_KEY_REQUIRED" ? message.replace(/^PROVIDER_KEY_REQUIRED:\s*/, "") : message, code, requestId);
  }
  if (!response.ok) {
    if (userId) recordQueryError(userId, "ensemble_unavailable").catch(() => {});
    return jsonError(503, "None of the checking models could answer. Please try again shortly.", "ENSEMBLE_UNAVAILABLE", requestId, { "Retry-After": "30" });
  }

  const result = await response.json();
  if (apiKeyAuth) await apiKeyAuth.recordUsage();

  return NextResponse.json(
    { ...result, provider_source: "own_keys", request_id: requestId },
    { headers: { "x-request-id": requestId } },
  );
}

// Same contract as /api/query: a deployment with no database says so in JSON.
export async function POST(req: NextRequest) {
  try {
    return await handlePost(req);
  } catch (err) {
    if (err instanceof BackendNotConfiguredError) {
      return NextResponse.json(
        { error: "This deployment has no backend configured.", code: "BACKEND_NOT_CONFIGURED" },
        { status: 503, headers: { "Retry-After": "300" } },
      );
    }
    throw err;
  }
}

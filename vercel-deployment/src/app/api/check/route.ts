import { NextRequest, NextResponse } from "next/server";
import { getProfile, consumeCredits, getApiKeys, getTodayProviderSpendUsd, recordQueryError } from "@/lib/supabase/services";
import { authenticateApiKey } from "@/lib/apiKeyAuth";
import { getAuthenticatedUserId } from "@/lib/supabase/serverAuth";
import { getTeamContext } from "@/lib/supabase/team";
import { checkRateLimit, getClientIp, type Tier } from "@/lib/rateLimiter";
import { evaluateSpendCap, getDailySpendCapUsd } from "@/lib/spendCap";
import { BackendNotConfiguredError } from "@/lib/backendConfig";
import { paidMayUsePool, resolveKeyPolicy, type KeyPolicy } from "@/lib/providerSource";
import { consumePoolAllowance } from "@/lib/poolCap";
import { loadUserProviderKeys } from "@/lib/userProviderKeys";
import { validateCheckInput } from "@/lib/check";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Check mode: paste a draft (and, optionally, the sources it relies on) and get
// it verified claim by claim. One request is one credit and one pool query, like
// /api/query, but it makes fewer provider calls (1 to pull out the claims plus
// 2-3 verifiers, against 5 or more for a Fast council), which is the point.
//
// Nothing about a check is saved: no row in `queries`, no cache entry. The draft
// is the customer's work product, so it passes through and is gone.
//
// Auth, rate limits, plan checks, key policy and pool caps follow /api/query
// step for step; see that route for the reasoning behind each.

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
  if (profile?.plan_expires_at && new Date(profile.plan_expires_at) < new Date()) {
    return jsonError(402, "Your plan has expired. Contact us to renew.", "PLAN_EXPIRED", requestId);
  }

  // Key source: own keys only for paid accounts, the capped pool otherwise.
  const ownKeyRows = userId ? await getApiKeys(userId) : [];
  const hasOwnKeys = ownKeyRows.length > 0;
  let keyPolicy: KeyPolicy = resolveKeyPolicy({
    plan: profile?.plan,
    planExpiresAt: profile?.plan_expires_at,
    paidMayUsePool: paidMayUsePool(),
  }).keyPolicy;
  if (keyPolicy === "byok_only" && !hasOwnKeys) {
    return jsonError(
      400,
      "Your plan runs on your own provider keys. Add at least one in Dashboard, API keys, then try again.",
      "PROVIDER_KEY_REQUIRED",
      requestId,
    );
  }
  if (keyPolicy === "pool_fallback") {
    const pool = await consumePoolAllowance(userId ? `user:${userId}` : `ip:${getClientIp(req)}`);
    if (!pool.allowed) {
      if (hasOwnKeys) {
        keyPolicy = "byok_only";
      } else {
        const isGlobal = pool.reason === "pool_global_daily_cap";
        return jsonError(
          isGlobal ? 503 : 429,
          isGlobal
            ? "The shared free pool is used up for today. Add your own provider key to keep going, or try again tomorrow."
            : "You have used today's share of the free pool. Add your own provider key to keep going, or try again tomorrow.",
          pool.reason,
          requestId,
          { "Retry-After": String(pool.retryAfterSeconds) },
        );
      }
    }
  }

  if (userId && profile) {
    const consumption = await consumeCredits(userId, 1, profile);
    if (!consumption.success) return jsonError(402, "Out of credits. Upgrade your plan to continue.", "OUT_OF_CREDITS", requestId);
  }

  const dailySpendCapUsd = getDailySpendCapUsd();
  if (dailySpendCapUsd !== null) {
    const spend = evaluateSpendCap(await getTodayProviderSpendUsd(), dailySpendCapUsd);
    if (spend.blocked) {
      return jsonError(
        503,
        "MultiLLM is temporarily limited due to high demand. Please try again later.",
        "SPEND_CAP_REACHED",
        requestId,
        { "Retry-After": "300" },
      );
    }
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
        key_policy: keyPolicy,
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
    { ...result, provider_source: keyPolicy === "byok_only" ? "own_keys" : hasOwnKeys ? "own_keys_then_pool" : "pool", request_id: requestId },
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

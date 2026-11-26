import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/client";
import {
  getProfile,
  consumeCredits,
  getApiKeys,
  getClientProject,
  getTodayProviderSpendUsd,
  recordQueryError,
} from "@/lib/supabase/services";
import { authenticateApiKey } from "@/lib/apiKeyAuth";
import { getAuthenticatedUserId } from "@/lib/supabase/serverAuth";
import { getTeamContext } from "@/lib/supabase/team";
import { checkRateLimit, getClientIp, type Tier } from "@/lib/rateLimiter";
import { loadUserProviderKeys } from "@/lib/userProviderKeys";
import { evaluateSpendCap, getDailySpendCapUsd } from "@/lib/spendCap";
import { BackendNotConfiguredError } from "@/lib/backendConfig";
import { estimateQueryCostUsd } from "@/lib/providerCost";
import { maybeSendLowCreditsEmail } from "@/lib/lifecycleEmails";
import { paidMayUsePool, resolveKeyPolicy, type KeyPolicy } from "@/lib/providerSource";
import { consumePoolAllowance } from "@/lib/poolCap";
import { buildCacheKey, cacheTtlSeconds, getCachedResult, isCacheable, putCachedResult } from "@/lib/responseCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Vercel injects this automatically at runtime from the "backend" service
// binding declared in vercel.json -- never set it manually as a Vercel env
// var. Falls back to a plain localhost URL for local dev (`uvicorn` running
// the query-ensemble function directly, outside the Services model).
const PYTHON_ENSEMBLE_URL = process.env.PYTHON_ENSEMBLE_INTERNAL_URL || "http://localhost:8000";

// Deep Review (cross-check the final answer with one extra provider call for
// an explicit confidence score) is a paid-tier feature -- gated here, not in
// the UI alone, since the UI toggle is trivially bypassable.
const DEEP_REVIEW_PLANS = new Set(["pro", "enterprise"]);

/** The ensemble's routing decision, mirrored from its x-multillm-decision
 * header so it survives into logs that record headers but never bodies. */
export interface EnsembleResult {
  result: any;
  decision: string | null;
}

/** The ensemble rejected the request itself (HTTP 400) -- e.g. a
 * providers_only allowlist that matches nothing configured. Distinct from
 * "the backend is down": that is the caller's mistake, so it must surface as
 * a 400 with the reason, not as a retryable 503 outage. */
export interface EnsembleClientError {
  clientError: string;
}

/** Pulls the human-readable reason out of a FastAPI error body without ever
 * throwing -- an unparseable body just gets a generic message. */
async function readClientError(response: Response): Promise<EnsembleClientError> {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string" && body.detail) return { clientError: body.detail };
  } catch {
    // fall through to the generic message
  }
  return { clientError: "The request was rejected by the ensemble." };
}

function clientErrorResponse(error: EnsembleClientError, requestId: string) {
  return NextResponse.json(
    { error: error.clientError, code: "INVALID_REQUEST", request_id: requestId },
    { status: 400, headers: { "x-request-id": requestId } }
  );
}

async function callPythonEnsemble(
  prompt: string,
  options: any = {},
  requestId?: string
): Promise<EnsembleResult | EnsembleClientError | null> {
  try {
    const response = await fetch(`${PYTHON_ENSEMBLE_URL}/api/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-secret": process.env.INTERNAL_API_SECRET || "",
        ...(requestId ? { "x-request-id": requestId } : {}),
      },
      body: JSON.stringify({ prompt, ...options }),
      signal: AbortSignal.timeout(55000),
    });

    if (response.status === 400) {
      return await readClientError(response);
    }
    if (!response.ok) {
      throw new Error(`Python ensemble returned ${response.status}`);
    }

    // Returned alongside the body rather than discarded: the header is the
    // only form of the routing decision that reaches an access log.
    //
    // Read defensively. This is observability metadata, and no failure to
    // obtain it may be allowed to fail the query itself -- reading it
    // unguarded threw on any response without a spec-complete headers object
    // and turned a perfectly good ensemble answer into a 503.
    return {
      result: await response.json(),
      decision: response.headers?.get?.("x-multillm-decision") ?? null,
    };
  } catch (error) {
    console.warn("Python ensemble unavailable, falling back to mock:", error);
    return null;
  }
}

// A deployment with no database behind it must say so, in JSON, to an API
// caller -- not return an empty 500. (BackendNotConfiguredError is thrown by
// the Supabase client on first use; see lib/backendConfig.ts.)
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

// Feature 2 (streaming synthesis): same request as callPythonEnsemble, but to
// the SSE-emitting sibling route, with a longer timeout -- the user is
// actively watching tokens arrive, so a slow-but-progressing stream
// shouldn't be cut off at the same 55s budget used for a single blocking
// call.
async function streamPythonEnsemble(
  prompt: string,
  options: any = {},
  requestId?: string
): Promise<Response | EnsembleClientError | null> {
  try {
    const response = await fetch(`${PYTHON_ENSEMBLE_URL}/api/query/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        "x-internal-secret": process.env.INTERNAL_API_SECRET || "",
        ...(requestId ? { "x-request-id": requestId } : {}),
      },
      body: JSON.stringify({ prompt, ...options }),
      signal: AbortSignal.timeout(90000),
    });
    if (response.status === 400) {
      return await readClientError(response);
    }
    if (!response.ok || !response.body) {
      console.warn("Python ensemble stream returned", response.status);
      return null;
    }
    return response;
  } catch (error) {
    console.warn("Python ensemble stream unavailable:", error);
    return null;
  }
}

async function handlePost(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  let prompt = "";
  let options: any = {};
  let requestedProjectId = "";
  let requestedDeepReview = false;
  let requestedStream = false;
  let requestedLocalOnly = false;
  let requestedMode: "fast" | "deep" | null = null;
  let requestedNoCache = false;
  // No-logging mode: this request leaves no trace in history or the cache.
  // Either the body flag or the header (the header is for OpenAI-SDK callers,
  // who can set default headers but not extra body fields).
  let noLog = req.headers.get("x-multillm-no-log") === "1";

  // Programmatic access via a generated API key takes precedence over the
  // dashboard's own logged-in session. Neither is ever taken from the
  // request body -- that would let a caller claim any user_id they like.
  const apiKeyAuth = await authenticateApiKey(req);
  const sessionUserId = apiKeyAuth ? null : await getAuthenticatedUserId();
  // A session user on a team resolves to their team owner's tenant for
  // billing/credits/BYO-keys/project-ownership purposes -- actorId (the real
  // signed-in person) is kept separately only to tag queries.actor_id for
  // "asked by Jane" attribution. An API-key call has no team concept of its
  // own: the key's owner (apiKeyAuth.userId) already *is* the tenant.
  const tenantId = sessionUserId ? (await getTeamContext(sessionUserId)).tenantId : null;
  const userId = apiKeyAuth?.userId || tenantId || sessionUserId || "";
  const actorId = apiKeyAuth ? null : sessionUserId || null;
  // The id this query will be saved under in history (anonymous requests are
  // not saved, so have none). Assigned up front rather than read back from the
  // insert so it can go in a response *header*, which a streaming response
  // must send before the answer exists. GET /api/queries/{id} reads it back.
  let queryId = userId ? crypto.randomUUID() : null;

  try {
    const body = await req.json();
    prompt = typeof body?.prompt === "string" ? body.prompt : "";
    requestedProjectId = typeof body?.project_id === "string" ? body.project_id : "";
    requestedDeepReview = body?.deep_review === true;
    requestedStream = body?.stream === true;
    requestedLocalOnly = body?.local_only === true;
    requestedNoCache = body?.cache === false;
    if (body?.no_log === true) noLog = true;
    // A no-log request is never saved, so it has no history id either.
    if (noLog) queryId = null;
    requestedMode = body?.mode === "deep" ? "deep" : body?.mode === "fast" ? "fast" : null;
    options = {
      bot_count: body?.bot_count,
      top_k: body?.top_k,
      privacy_redaction: body?.privacy_redaction,
      // New per-request routing constraints (see docs/api/page.tsx). Each is
      // validated/normalized here so the ensemble backend receives only sane
      // values; an unknown provider name fragment is ignored rather than
      // rejected, because provider names drift as providers are added.
      ...(Array.isArray(body?.providers_only) && body.providers_only.length > 0
        ? { providers_only: body.providers_only.filter((p: any) => typeof p === "string") }
        : {}),
      ...(typeof body?.max_cost_usd === "number" && body.max_cost_usd > 0
        ? { max_cost_usd: body.max_cost_usd }
        : {}),
      ...(typeof body?.max_latency_ms === "number" && body.max_latency_ms > 0
        ? { max_latency_ms: body.max_latency_ms }
        : {}),
    };
  } catch {
    // fall through
  }

  if (!prompt.trim()) {
    return NextResponse.json({ error: "Missing prompt" }, { status: 400 });
  }

  // A project_id is only ever trusted once verified to belong to this
  // user -- same "never trust a client-supplied id" rule as user_id itself.
  let projectId: string | null = null;
  if (requestedProjectId && userId) {
    const project = await getClientProject(requestedProjectId);
    if (project && project.user_id === userId && project.is_active) {
      projectId = project.id;
    }
  }

  const profile = userId ? await getProfile(userId) : null;

  // Anonymous callers (no account, no key) have no profile and fall to the
  // free tier's limits; Deep Review stays a paid-plan feature for them too.
  const tier: Tier = (apiKeyAuth?.tier as Tier) || (profile?.plan as Tier) || "free";
  // Phase 1 of the adaptive-hierarchy roadmap: Fast vs Deep mode. Same
  // per-request-override-then-profile-fallback pattern as local_only below.
  // Computed before deepReviewAllowed since mode=="deep" is also a trigger
  // for Deep Review (still gated by DEEP_REVIEW_PLANS either way).
  const mode: "fast" | "deep" = requestedMode || (profile?.default_mode === "deep" ? "deep" : "fast");
  const wantsDeepReview = requestedDeepReview || mode === "deep";
  const deepReviewAllowed = wantsDeepReview && DEEP_REVIEW_PLANS.has(profile?.plan || "free");
  // Feature 4: local-only mode. A per-request flag takes precedence (lets an
  // anonymous visitor, who has no profile row, still use it from
  // localStorage), falling back to the logged-in user's saved preference so
  // it stays on across sessions/devices without the client re-sending it.
  const localOnly = requestedLocalOnly || profile?.local_only_mode === true;
  const identityKey = apiKeyAuth
    ? `key:${apiKeyAuth.keyId}`
    : userId
      ? `user:${userId}`
      : undefined;
  const rateLimit = await checkRateLimit({ ip: getClientIp(req), identityKey, tier });
  if (!rateLimit.allowed) {
    const message =
      rateLimit.reason === "anon_daily_cap"
        ? "MultiLLM's free anonymous demo has hit its query limit for today. Sign up for a free account to keep going."
        : "Rate limit exceeded. Please slow down.";
    return NextResponse.json(
      { error: message, code: rateLimit.reason },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } }
    );
  }

  // profiles.is_active and .plan_expires_at exist in the schema (and are
  // already enforced for platform API keys via getPlatformApiKeyByHash's own
  // is_active filter) but were never actually checked on this, the session
  // path -- a deactivated or expired account could still query normally.
  // This is what makes revoking a demo/trial account (see scripts/
  // demo-account.mjs) actually take effect rather than being cosmetic.
  if (profile && profile.is_active === false) {
    return NextResponse.json({ error: "This account has been deactivated." }, { status: 403 });
  }
  if (profile?.plan_expires_at && new Date(profile.plan_expires_at) < new Date()) {
    return NextResponse.json(
      { error: "Your plan has expired. Contact us to renew." },
      { status: 402 }
    );
  }

  // Provider source. Paid accounts run on their OWN provider keys only (the
  // platform keys are never loaded for them); anonymous, free and trial/pilot
  // traffic uses the capped platform pool, their own keys first if they added
  // any. See lib/providerSource.ts. Local-only mode calls no remote provider,
  // so none of this applies to it.
  const ownKeyRows = !localOnly && userId ? await getApiKeys(userId) : [];
  const hasOwnKeys = ownKeyRows.length > 0;
  let keyPolicy: KeyPolicy = resolveKeyPolicy({
    plan: profile?.plan,
    planExpiresAt: profile?.plan_expires_at,
    paidMayUsePool: paidMayUsePool(),
  }).keyPolicy;
  if (!localOnly && keyPolicy === "byok_only" && !hasOwnKeys) {
    return NextResponse.json(
      {
        error: "Your plan runs on your own provider keys. Add at least one in Dashboard, API keys, then try again.",
        code: "PROVIDER_KEY_REQUIRED",
        request_id: requestId,
      },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  // Response cache: only a request served entirely from the pool is cacheable
  // (no own keys, no streaming, no Deep Review, not local-only, and the caller
  // has not sent cache:false). A hit costs no credit and no pool allowance.
  const cacheTtl = cacheTtlSeconds();
  const cacheable =
    !localOnly &&
    !requestedStream &&
    !deepReviewAllowed &&
    keyPolicy === "pool_fallback" &&
    !hasOwnKeys &&
    !requestedNoCache &&
    !noLog &&
    cacheTtl > 0;
  const cacheScope = userId ? `user:${userId}` : `ip:${getClientIp(req)}`;
  const cacheKey = cacheable
    ? buildCacheKey({
        scope: cacheScope,
        prompt,
        mode,
        botCount: typeof options.bot_count === "number" ? options.bot_count : undefined,
        topK: typeof options.top_k === "number" ? options.top_k : undefined,
        providersOnly: options.providers_only,
        privacyRedaction: typeof options.privacy_redaction === "boolean" ? options.privacy_redaction : undefined,
      })
    : null;
  const cacheHit = cacheKey ? await getCachedResult(cacheKey) : null;
  const cacheStatus: "hit" | "miss" | "bypass" = cacheHit ? "hit" : cacheKey ? "miss" : "bypass";

  // The pool is capped per account and globally. Spent before credits so a
  // capped request is not charged. An account with its own keys that hits a
  // cap carries on from those keys alone instead of being refused.
  if (!cacheHit && !localOnly && keyPolicy === "pool_fallback") {
    const pool = await consumePoolAllowance(userId ? `user:${userId}` : `ip:${getClientIp(req)}`);
    if (!pool.allowed) {
      if (hasOwnKeys) {
        keyPolicy = "byok_only";
      } else {
        const isGlobal = pool.reason === "pool_global_daily_cap";
        return NextResponse.json(
          {
            error: isGlobal
              ? "The shared free pool is used up for today. Add your own provider key to keep going, or try again tomorrow."
              : "You have used today's share of the free pool. Add your own provider key to keep going, or try again tomorrow.",
            code: pool.reason,
            request_id: requestId,
          },
          {
            status: isGlobal ? 503 : 429,
            headers: { "Retry-After": String(pool.retryAfterSeconds), "x-request-id": requestId },
          },
        );
      }
    }
  }

  // Atomic check-and-decrement: closes a real race in the old flow (a
  // separate read-then-write decrementCredits() call after the fact) where
  // two concurrent requests could both pass a stale "credits > 0" read and
  // both decrement, going negative. Doing this up front -- rather than only
  // after a successful ensemble call -- means a request that fails
  // downstream (e.g. the 503 below) still spends the credit; that's a
  // deliberate trade-off for closing the race, not an oversight.
  if (!cacheHit && userId && profile) {
    const consumption = await consumeCredits(userId, 1, profile);
    if (!consumption.success) {
      return NextResponse.json(
        { error: "Out of credits. Upgrade your plan to continue." },
        { status: 402 }
      );
    }
    // Fire-and-forget: a lifecycle email should never block or fail the
    // query itself. No-ops unless this just dropped below 10% of the plan's
    // allowance, and is deduped per credit period (see tryClaimLifecycleEmail).
    maybeSendLowCreditsEmail(profile, consumption.remainingCredits).catch((err) =>
      console.warn("Low-credits email failed:", err)
    );
  }

  // Global daily spend cap: once today's estimated provider cost (across
  // every account combined) reaches the cap, stop calling paid providers
  // entirely rather than let individual accounts keep spending past it.
  // Checked after credits (a capped-out request still cost the user a
  // credit, same trade-off as the downstream-failure case above) but before
  // any provider is actually called. Doesn't apply to local-only mode at
  // all -- it makes zero paid-provider calls, so it can't contribute to (or
  // be blocked by) a cap that exists purely to bound paid-provider spend.
  const dailySpendCapUsd = getDailySpendCapUsd();
  if (!cacheHit && !localOnly && dailySpendCapUsd !== null) {
    const todaySpendUsd = await getTodayProviderSpendUsd();
    const spendCap = evaluateSpendCap(todaySpendUsd, dailySpendCapUsd);
    if (spendCap.warn && !spendCap.blocked) {
      console.warn(
        `ALERT: daily provider spend at $${todaySpendUsd.toFixed(2)} of $${dailySpendCapUsd.toFixed(2)} cap (>=80%).`
      );
    }
    if (spendCap.blocked) {
      console.warn(
        `Daily provider spend cap reached ($${todaySpendUsd.toFixed(2)} of $${dailySpendCapUsd.toFixed(2)}) -- refusing to call paid providers.`
      );
      return NextResponse.json(
        {
          error: "MultiLLM is temporarily limited due to high demand. Please try again later.",
          code: "SPEND_CAP_REACHED",
          request_id: requestId,
        },
        { status: 503, headers: { "Retry-After": "300", "x-request-id": requestId } }
      );
    }
  }

  // BYO provider keys: if the user has connected their own (encrypted at
  // rest, decrypted only here, server-side, for this one request), run
  // their query against those instead of the platform's keys, falling back
  // to the platform's per-provider when they haven't connected one. Skipped
  // entirely for local-only mode -- nothing would use them, so there's no
  // reason to decrypt a user's keys on a request that won't call any
  // remote provider.
  const userProviderKeys = !cacheHit && hasOwnKeys ? await loadUserProviderKeys(userId, ownKeyRows) : null;
  if (userProviderKeys) {
    options = { ...options, provider_keys: userProviderKeys };
  }
  if (deepReviewAllowed) {
    options = { ...options, deep_review: true };
  }
  if (localOnly) {
    options = { ...options, local_only: true };
  }
  // mode itself is forwarded unconditionally, unlike deep_review above --
  // bot_count is already a fully client-controlled, ungated field today, so
  // deep mode's bot_count bump riding along with it is no new exposure.
  // Deep Review's extra paid-tier call stays gated by deepReviewAllowed
  // above regardless of what mode is set to.
  options = { ...options, mode, key_policy: keyPolicy };

  if (requestedStream) {
    return handleStreamingQuery({ prompt, options, requestId, queryId, userId, actorId, projectId, apiKeyAuth });
  }

  // Policy: when the Python ensemble is unreachable, fail loudly (503) rather
  // than answer with canned text and fake scores. A fabricated "answer" that
  // looks real is worse than a clear, retryable error -- the caller would have
  // no way to tell the difference. (The canned demo client that used to sit
  // behind this was deleted along with demo mode.)
  const ensembleResponse = cacheHit
    ? { result: cacheHit.result, decision: cacheHit.decision }
    : await callPythonEnsemble(prompt, options, requestId);
  if (ensembleResponse && "clientError" in ensembleResponse) {
    return clientErrorResponse(ensembleResponse, requestId);
  }
  if (!ensembleResponse) {
    if (userId) recordQueryError(userId, "ensemble_unavailable").catch(() => {});
    return NextResponse.json(
      {
        error: "The ensemble backend is temporarily unavailable. Please try again shortly.",
        code: "ENSEMBLE_UNAVAILABLE",
        request_id: requestId,
      },
      { status: 503, headers: { "Retry-After": "30", "x-request-id": requestId } }
    );
  }

  const { result: pythonResult, decision: ensembleDecision } = ensembleResponse;
  if (cacheKey && !cacheHit && isCacheable(pythonResult)) {
    // Best-effort and off the response path: a cache failure never fails a query.
    putCachedResult(cacheKey, pythonResult, ensembleDecision, cacheTtl).catch(() => {});
  }

  const answer: string = pythonResult.answer;
  const metrics: any = {
    accuracy: pythonResult.metrics?.top_score || 0,
    latency_s: (pythonResult.metrics?.latency_ms || 0) / 1000,
    carbon_saved_g: pythonResult.metrics?.carbon_saved_g || 0,
    emissions_g: pythonResult.metrics?.emissions_g || 0,
    providers_used: pythonResult.providers_used || [],
  };
  const candidates: any[] = pythonResult.candidates || [];
  const sources: any[] = pythonResult.sources || [];
  const tokenSavings: Record<string, number> | null = pythonResult.token_savings || null;
  const refinedPrompt: string | null = pythonResult.refined_prompt || null;
  const deepReviewConfidence: number | null =
    typeof pythonResult.confidence_score === "number" ? pythonResult.confidence_score : null;

  const estimatedCostUsd = estimateQueryCostUsd({ prompt, candidates, finalAnswer: answer });

  // Save query history if userId provided
  let savedQueryId: string | null = null;
  if (userId && queryId) {
    const supabase = createServerSupabaseClient();
    const queryRecord = {
      id: queryId,
      user_id: userId,
      project_id: projectId,
      actor_id: actorId,
      prompt,
      answer,
      top_provider: candidates[0]?.provider_name || "MultiLLM",
      top_model: candidates[0]?.model || "ensemble",
      confidence_score: metrics.accuracy,
      latency_ms: metrics.latency_s * 1000,
      carbon_saved: metrics.carbon_saved_g,
      emissions: metrics.emissions_g,
      candidates,
      sources,
      estimated_cost_usd: estimatedCostUsd,
    };
    const saved = await supabase.from("queries").insert(queryRecord as any);
    // Only advertise the id when the row exists, so a caller never gets a
    // query_id that 404s because the insert failed.
    if (saved?.error) {
      console.warn("Failed to save query history:", saved.error.message);
    } else {
      savedQueryId = queryId;
    }
  }

  if (apiKeyAuth) {
    await apiKeyAuth.recordUsage();
  }

  return NextResponse.json(
    {
      answer,
      metrics,
      _source: "python-ensemble",
      _candidates: candidates,
      _sources: sources,
      token_savings: tokenSavings,
      refined_prompt: refinedPrompt,
      request_id: requestId,
      // Id of this query in history (GET /api/queries/{id}); null when it
      // was not saved (anonymous request, or the save failed).
      query_id: savedQueryId,
      project_id: projectId,
      deep_review_confidence: deepReviewConfidence,
      // Agreed/disputed points from the merge step, or null.
      analysis: pythonResult.analysis ?? null,
      // Feature 1: which category/providers this prompt was routed to --
      // same info already logged server-side (ai_client.py's _route_for_query),
      // surfaced here too so it's visible without digging through logs.
      routing: pythonResult.routing || null,
      // ai_client.py's _generate_candidates already computes this sanitized
      // (no keys, no raw exception text -- see classify_failure) per-bot
      // failure list specifically "for surfacing to the API response" per
      // its own docstring, but nothing between there and here ever read it,
      // so every partial ensemble failure was invisible to callers and to
      // us. Surfacing it closes that gap -- a caller (or we, watching
      // production) can now tell a degraded-but-answered query from a fully
      // healthy one instead of only ever seeing whichever providers survived.
      provider_failures: pythonResult.provider_failures || [],
      // Which key source served this and whether it came from the cache. A hit
      // used no provider, no credit and no pool allowance.
      provider_source: keyPolicy === "byok_only" ? "own_keys" : hasOwnKeys ? "own_keys_then_pool" : "pool",
      ...(noLog ? { no_log: true } : {}),
      cache: { status: cacheStatus, ...(cacheHit ? { age_seconds: cacheHit.ageSeconds } : {}) },
    },
    {
      headers: {
        "x-request-id": requestId,
        "x-multillm-cache": cacheStatus,
        ...(noLog ? { "x-multillm-no-log": "1" } : {}),
        ...(ensembleDecision ? { "x-multillm-decision": ensembleDecision } : {}),
        ...(savedQueryId ? { "x-multillm-query-id": savedQueryId } : {}),
      },
    }
  );
}

// Feature 2 (streaming synthesis): proxies the Python ensemble's SSE stream
// straight through to the browser, byte for byte, while also watching each
// event go by to capture the final "done" payload -- once the upstream
// stream closes, the same accounting the non-streaming path does inline
// (query history, API-key usage) runs using that captured payload instead of
// a whole-response JSON body.
async function handleStreamingQuery(params: {
  prompt: string;
  options: any;
  requestId: string;
  queryId: string | null;
  userId: string;
  actorId: string | null;
  projectId: string | null;
  apiKeyAuth: Awaited<ReturnType<typeof authenticateApiKey>>;
}) {
  const { prompt, options, requestId, queryId, userId, actorId, projectId, apiKeyAuth } = params;

  const upstream = await streamPythonEnsemble(prompt, options, requestId);
  if (upstream && "clientError" in upstream) {
    return clientErrorResponse(upstream, requestId);
  }
  if (!upstream || !upstream.body) {
    if (userId) recordQueryError(userId, "ensemble_unavailable").catch(() => {});
    return NextResponse.json(
      {
        error: "The ensemble backend is temporarily unavailable. Please try again shortly.",
        code: "ENSEMBLE_UNAVAILABLE",
        request_id: requestId,
      },
      { status: 503, headers: { "Retry-After": "30", "x-request-id": requestId } }
    );
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let doneEvent: any = null;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstream.body!.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);

          buffer += decoder.decode(value, { stream: true });
          let separatorIndex;
          while ((separatorIndex = buffer.indexOf("\n\n")) !== -1) {
            const rawEvent = buffer.slice(0, separatorIndex);
            buffer = buffer.slice(separatorIndex + 2);
            const dataLine = rawEvent.split("\n").find((line) => line.startsWith("data:"));
            if (!dataLine) continue;
            try {
              const parsed = JSON.parse(dataLine.slice(5).trim());
              if (parsed.event === "done") doneEvent = parsed;
            } catch {
              // Malformed SSE line -- ignore, the client gets the raw bytes
              // either way and can surface its own parse error if it cares.
            }
          }
        }
      } catch (error) {
        console.warn("Streaming ensemble response interrupted:", error);
      } finally {
        controller.close();
      }

      if (!doneEvent) {
        // Stream ended without ever producing a "done" event (error event,
        // or the connection dropped) -- nothing to record.
        return;
      }

      const metrics: any = {
        accuracy: doneEvent.metrics?.top_score || 0,
        latency_s: (doneEvent.metrics?.latency_ms || 0) / 1000,
        carbon_saved_g: doneEvent.metrics?.carbon_saved_g || 0,
        emissions_g: doneEvent.metrics?.emissions_g || 0,
        providers_used: doneEvent.providers_used || [],
      };
      const estimatedCostUsd = estimateQueryCostUsd({
        prompt,
        candidates: doneEvent.candidates || [],
        finalAnswer: doneEvent.answer,
      });

      if (userId && queryId) {
        const supabase = createServerSupabaseClient();
        const queryRecord = {
          id: queryId,
          user_id: userId,
          project_id: projectId,
          actor_id: actorId,
          prompt,
          answer: doneEvent.answer,
          top_provider: doneEvent.candidates?.[0]?.provider_name || "MultiLLM",
          top_model: doneEvent.candidates?.[0]?.model || "ensemble",
          confidence_score: metrics.accuracy,
          latency_ms: metrics.latency_s * 1000,
          carbon_saved: metrics.carbon_saved_g,
          emissions: metrics.emissions_g,
          candidates: doneEvent.candidates || [],
          sources: doneEvent.sources || [],
          estimated_cost_usd: estimatedCostUsd,
        };
        await supabase.from("queries").insert(queryRecord as any);
      }

      if (apiKeyAuth) {
        await apiKeyAuth.recordUsage();
      }
    },
  });

  // Copied from the upstream SSE response rather than recomputed: the
  // ensemble is the only thing that knows how it actually routed, and on this
  // path the body is a token stream that no log will ever parse.
  const upstreamDecision = upstream.headers?.get?.("x-multillm-decision") ?? null;

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "x-request-id": requestId,
      ...(upstreamDecision ? { "x-multillm-decision": upstreamDecision } : {}),
      // Sent before the answer exists, so unlike the JSON path it cannot know
      // the save succeeded; if the insert fails the lookup simply 404s.
      ...(queryId ? { "x-multillm-query-id": queryId } : {}),
    },
  });
}

export async function GET() {
  // Try Python ensemble health check
  try {
    const response = await fetch(`${PYTHON_ENSEMBLE_URL}/api/health`, {
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const health = await response.json();
      return NextResponse.json({
        models: health.provider_status?.split("\n").filter(Boolean).map((l: string) => l.trim()) || [],
        _source: "python-ensemble",
        _health: health,
      });
    }
  } catch {
    // fall through
  }

  // No canned model list: a health check that invents an answer when the
  // ensemble is down would hide exactly the outage it exists to report.
  return NextResponse.json(
    { error: "The ensemble backend is unreachable.", code: "ENSEMBLE_UNAVAILABLE", _source: "unavailable" },
    { status: 503, headers: { "Retry-After": "30" } },
  );
}
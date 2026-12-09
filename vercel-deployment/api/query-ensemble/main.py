"""Vercel Python Function: Multi-LLM Ensemble Query Endpoint

Deployed as a Vercel Service (see vercel-deployment/vercel.json's `services`
block) rather than a plain /api function -- Next.js's App Router claims the
whole /api/* namespace for itself, so a sibling Python function placed
directly under /api is unreachable in production regardless of vercel.json
`functions` config (confirmed empirically: it silently returns Next's own
404 page instead of ever invoking this file). Its dependencies
(ai_client.py, local_models.py, token_optimizer.py, knowledge_sources/) are
vendored copies in this same directory rather than imported from the
repo root, since this project's Vercel Root Directory is vercel-deployment/
and a deployed function can't reach files above that.
"""

from __future__ import annotations

import json
import logging
import os
import time
import uuid

import sentry_sdk
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from ai_client import (
    redact_sensitive,
    build_provider_stack,
    SourceIndex,
    build_ensemble_answer,
    build_ensemble_answer_stream,
    maybe_refine_prompt,
    format_provider_status,
    SOURCES_DIR,
    MAX_PARALLEL_BOTS,
    parse_int_env,
    parse_bool_env,
    NoRemoteProviderAnsweredError,
    AllProvidersTimedOutError,
    PROVIDER_TIMEOUT_SECONDS,
)
from token_optimizer import estimate_tokens
from check_engine import CheckInputError, CheckUnavailableError, run_check
from starlette.concurrency import run_in_threadpool
from sentry_scrub import sentry_options

# Rough, published-order-of-magnitude estimate (not a measured value) used to
# turn real token counts into an illustrative gCO2 figure. There is no actual
# per-provider energy metering in this stack; presenting this as more precise
# than "estimate" would just be a fancier fabrication.
CARBON_G_PER_1K_TOKENS = 0.5

logger = logging.getLogger("query_ensemble")
if not logger.handlers:
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(name)s: %(message)s")

# Shares the same Sentry project as the Next.js app (NEXT_PUBLIC_SENTRY_DSN
# is a plain project-wide Vercel env var, readable here too) -- failures in
# this service are at least as important to see as the frontend's, and it's
# the one actually calling flaky third-party LLM providers. No-ops locally
# when the var isn't set. tracesSampleRate 0 for the same reason as the
# Next.js side: errors only, not full APM, on a free-tier project.
#
# The options come from sentry_scrub.py, NOT Sentry's defaults: by default an
# error here would send each stack frame's local variables, which hold the
# user's prompt and any decrypted bring-your-own provider keys, to Sentry.
if os.environ.get("NEXT_PUBLIC_SENTRY_DSN"):
    sentry_sdk.init(**sentry_options(os.environ["NEXT_PUBLIC_SENTRY_DSN"]))

app = FastAPI(title="MultiLLM Ensemble API")

# This function is a Vercel serverless function meant to be called ONLY by
# this project's own Next.js API routes (server-side), never directly by a
# browser. It carries no user-facing auth of its own, so it must reject any
# request that doesn't present the shared secret the Next.js side attaches.
INTERNAL_API_SECRET = os.environ.get("INTERNAL_API_SECRET", "")
APP_ORIGIN = os.environ.get("APP_ORIGIN", "")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[APP_ORIGIN] if APP_ORIGIN else [],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "x-internal-secret"],
)


@app.middleware("http")
async def require_internal_secret(request: Request, call_next):
    if request.url.path == "/api/health":
        return await call_next(request)
    provided = request.headers.get("x-internal-secret", "")
    if not INTERNAL_API_SECRET or provided != INTERNAL_API_SECRET:
        return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
    return await call_next(request)


# Defense-in-depth backstop: the Next.js layer already enforces tier-aware
# per-user limits before it ever calls this function, so this only needs a
# coarse per-caller cap in case that layer is bypassed or misbehaves (e.g. a
# retry storm).
#
# Backed by Upstash Redis (REST API) when UPSTASH_REDIS_REST_URL/TOKEN (or
# the Vercel Marketplace "Upstash for Redis" product's KV_REST_API_URL/TOKEN)
# are set -- shared across every serverless instance -- and by an in-memory,
# per-process dict otherwise. Mirrors vercel-deployment/src/lib/rateLimiter.ts
# on the Next.js side; keep both in sync. Redis being unreachable fails OPEN
# (the request is allowed) rather than blocking every request on a
# rate-limiter outage.
_rate_buckets: Dict[str, Dict[str, float]] = {}
_RATE_WINDOW_SECONDS = 60.0
QUERY_RATE_LIMIT_PER_MINUTE = parse_int_env("QUERY_RATE_LIMIT_PER_MINUTE", default=1000, minimum=1, maximum=100000)

# The Vercel Marketplace "Upstash for Redis" product injects
# KV_REST_API_URL/TOKEN (a holdover from the sunset @vercel/kv naming), not
# the raw Upstash UPSTASH_REDIS_REST_* names -- check both.
UPSTASH_URL = (os.environ.get("UPSTASH_REDIS_REST_URL") or os.environ.get("KV_REST_API_URL") or "").rstrip("/")
UPSTASH_TOKEN = os.environ.get("UPSTASH_REDIS_REST_TOKEN") or os.environ.get("KV_REST_API_TOKEN") or ""
USE_REDIS_RATE_LIMIT = bool(UPSTASH_URL and UPSTASH_TOKEN)


def _client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def _redis_rate_limit_exceeded(key: str) -> Optional[int]:
    """Returns retry_after_seconds if the caller is over budget, else None.
    Raises on a genuine Redis error so the caller can fail open."""
    import httpx as _httpx

    redis_key = f"ratelimit:query-ensemble:{key}"
    async with _httpx.AsyncClient(timeout=5.0) as client:
        headers = {"Authorization": f"Bearer {UPSTASH_TOKEN}"}
        incr_resp = await client.get(f"{UPSTASH_URL}/INCR/{redis_key}", headers=headers)
        incr_resp.raise_for_status()
        count = incr_resp.json()["result"]
        if count == 1:
            await client.get(f"{UPSTASH_URL}/EXPIRE/{redis_key}/{int(_RATE_WINDOW_SECONDS)}", headers=headers)
        if count > QUERY_RATE_LIMIT_PER_MINUTE:
            ttl_resp = await client.get(f"{UPSTASH_URL}/TTL/{redis_key}", headers=headers)
            ttl_resp.raise_for_status()
            ttl = ttl_resp.json()["result"]
            return ttl if ttl and ttl > 0 else int(_RATE_WINDOW_SECONDS)
        return None


def _memory_rate_limit_exceeded(key: str) -> Optional[int]:
    now = time.time()
    bucket = _rate_buckets.get(key)
    if bucket is None or now >= bucket["reset_at"]:
        _rate_buckets[key] = {"count": 1.0, "reset_at": now + _RATE_WINDOW_SECONDS}
        return None
    bucket["count"] += 1
    if bucket["count"] > QUERY_RATE_LIMIT_PER_MINUTE:
        return max(1, int(bucket["reset_at"] - now))
    return None


@app.middleware("http")
async def attach_request_id(request: Request, call_next):
    request.state.request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    response = await call_next(request)
    response.headers["x-request-id"] = request.state.request_id
    return response


@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.url.path == "/api/health":
        return await call_next(request)

    key = _client_key(request)
    retry_after: Optional[int] = None
    if USE_REDIS_RATE_LIMIT:
        try:
            retry_after = await _redis_rate_limit_exceeded(key)
        except Exception as exc:
            logger.warning("Redis rate limiter unavailable, failing open: %s", exc)
            retry_after = None
    else:
        retry_after = _memory_rate_limit_exceeded(key)

    if retry_after is not None:
        return JSONResponse(
            status_code=429,
            content={"detail": "Rate limit exceeded"},
            headers={"Retry-After": str(retry_after)},
        )
    return await call_next(request)


providers = build_provider_stack()
source_index = SourceIndex(SOURCES_DIR)
source_index.refresh()

BOT_COUNT = parse_int_env("BOT_COUNT", default=4, minimum=2, maximum=MAX_PARALLEL_BOTS)
PRIVACY_REDACTION = parse_bool_env("PRIVACY_REDACTION", True)


# MultiLLM is BYOK: a request that doesn't name a key policy gets the caller's
# own keys only. Module-level (read at request-parse time) so the tests that
# drive the platform-provider path can switch it; production never changes it.
DEFAULT_KEY_POLICY = "byok_only"


class QueryRequest(BaseModel):
    prompt: str
    bot_count: Optional[int] = None
    top_k: Optional[int] = 6
    privacy_redaction: Optional[bool] = None
    save_history: Optional[bool] = False
    # Caller's own decrypted provider keys (BYO), grouped by provider name.
    # Only ever logged by key, never by value -- see build_provider_stack().
    provider_keys: Optional[Dict[str, List[str]]] = None
    # Tier-gated on the Next.js side before this is ever set to true.
    deep_review: Optional[bool] = False
    # Feature 4: force the local TinyGPT provider only, zero remote calls.
    local_only: Optional[bool] = False
    # Phase 1 of the adaptive-hierarchy roadmap: Fast vs Deep mode. "deep"
    # today just raises bot_count and forces deep_review using existing
    # knobs (no coordinator yet) -- a later phase swaps in the real
    # hierarchy pipeline behind this same flag without changing the
    # request/response contract. Plain str (not Literal) with manual
    # normalization at the call site so a stray value falls back to "fast"
    # instead of 422ing the whole request.
    mode: Optional[str] = "fast"
    # Per-request routing constraints (see docs/api).
    providers_only: Optional[List[str]] = None
    max_cost_usd: Optional[float] = None
    max_latency_ms: Optional[float] = None
    # Which key sources this request may use. Decided on the Next.js side from
    # the account (never from the caller's body). MultiLLM is BYOK: the default,
    # and what the Next.js routes always send, is "byok_only" (the caller's own
    # keys only, the platform's are never loaded). "pool_fallback" (own keys
    # first, then env keys) must now be asked for explicitly -- it exists only
    # for direct local/test calls. Plain str with a normalization at the call
    # site, like `mode`.
    key_policy: Optional[str] = Field(default_factory=lambda: DEFAULT_KEY_POLICY)


class CandidateResponse(BaseModel):
    bot_name: str
    provider_name: str
    source_score: float
    bias_score: float
    clarity_score: float
    total_score: float
    text: str


class QueryResponse(BaseModel):
    answer: str
    candidates: List[CandidateResponse]
    sources: List[Dict[str, Any]]
    metrics: Dict[str, float]
    provider_status: str
    providers_used: List[str] = []
    refined_prompt: Optional[str] = None
    token_savings: Optional[Dict[str, float]] = None
    request_id: Optional[str] = None
    confidence_score: Optional[float] = None
    # Where the models agreed and split, from the merge step: {agreed, disputed,
    # agreement}. None when there was nothing to compare or the block was unusable.
    analysis: Optional[Dict[str, Any]] = None
    # Feature 1: which category/providers this prompt was routed to, surfaced
    # so routing can be verified/tuned from the response, not just server logs.
    routing: Optional[Dict[str, Any]] = None
    # Which bots failed and why (timeout / error / rate_limited), sanitized --
    # never a raw exception body or a key. Empty when every bot succeeded.
    provider_failures: List[Dict[str, str]] = []


def _latency_limit_seconds(request: "QueryRequest") -> "float | None":
    """How long each model call may take for THIS request, in seconds, or None
    to use the server's default.

    Built from the caller's max_latency_ms. It can only shorten the default
    (PROVIDER_TIMEOUT_SECONDS): a caller cannot lengthen a server limit that
    exists to keep the function inside its own maximum duration. Anything below
    one second is treated as one second, since no model call finishes faster.

    This bounds the model calls, which run in parallel; the synthesis step runs
    after them with its own limit, so total request time can still exceed it.
    """
    ms = request.max_latency_ms
    if ms is None or ms != ms or ms <= 0:  # missing, NaN or non-positive
        return None
    seconds = max(1.0, ms / 1000.0)
    return seconds if seconds < PROVIDER_TIMEOUT_SECONDS else None


def _latency_limit_message(request: "QueryRequest", limit_seconds: float) -> str:
    return (
        f"None of the models answered within max_latency_ms={request.max_latency_ms:g} "
        f"(each model call was limited to {limit_seconds:g}s). "
        "Raise max_latency_ms or leave it out."
    )


def _resolve_request_providers(request: "QueryRequest"):
    """Shared by both /api/query and /api/query/stream: resolve the actual
    provider stack for this one request, honoring BYO keys and local-only
    mode. Never built once at module scope -- it must never be shared across
    requests/users. request.provider_keys itself is never logged (only which
    providers ended up in use, by name).

    local_only=True rebuilds via build_provider_stack(local_only=True)
    rather than filtering the general `providers`/BYO stack by name --
    build_provider_stack() deliberately excludes the local model from the
    general stack (see its own comment), so it would never be found there
    to filter back out."""
    if request.local_only:
        try:
            return build_provider_stack(user_keys=request.provider_keys, local_only=True)
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    if request.key_policy == "byok_only":
        # Never falls back to the shared platform stack: a paid caller
        # without a usable key of their own gets a clear 400, not a quiet
        # answer from (and billed to) the platform.
        request_providers = build_provider_stack(
            user_keys=request.provider_keys,
            key_policy="byok_only",
            allow_platform_keys=False
        )
        if not request_providers:
            raise HTTPException(
                status_code=402,
                detail="No provider API keys configured. Add at least one provider key in the dashboard.",
            )
    else:
        request_providers = providers
        if request.provider_keys:
            request_providers = build_provider_stack(user_keys=request.provider_keys) or providers

    if not request_providers:
        raise HTTPException(status_code=503, detail="No providers configured. Set API keys.")

    # Apply providers_only allowlist when requested (e.g. providers_only=["gemini"]).
    # Matches case-insensitively against the provider's name. If no matching
    # provider survived, raise a 400 rather than falling back to everything --
    # the caller asked for a specific constraint and silently ignoring it would
    # break their expectations.
    if request.providers_only and not request.local_only:
        allowed = [p.strip().lower() for p in request.providers_only if isinstance(p, str) and p.strip()]
        if allowed:
            filtered = [
                p for p in request_providers
                if any(fragment in p.name.lower() for fragment in allowed)
            ]
            if not filtered:
                configured_names = [p.name for p in request_providers]
                raise HTTPException(
                    status_code=400,
                    detail=f"None of the requested providers ({allowed}) are available. Configured: {configured_names}",
                )
            request_providers = filtered

    return request_providers


@app.post("/api/query", response_model=QueryResponse)
async def query_ensemble(request: QueryRequest, http_request: Request, response: Response):
    request_id = getattr(http_request.state, "request_id", None) or str(uuid.uuid4())
    request_providers = _resolve_request_providers(request)

    bot_count = request.bot_count or BOT_COUNT
    bot_count = max(2, min(MAX_PARALLEL_BOTS, bot_count))
    mode = request.mode if request.mode in ("fast", "deep") else "fast"
    # Deep mode's only lever today is "more ensemble diversity" -- raise
    # toward the parallel-bot ceiling, but only when the caller didn't pin an
    # explicit bot_count themselves (an explicit value is a deliberate choice
    # that deep mode shouldn't silently override).
    if mode == "deep" and request.bot_count is None:
        bot_count = MAX_PARALLEL_BOTS
    # Local-only mode's only provider is the CPU-bound TinyGPT model -- every
    # "bot" is a separate from-scratch generation on the same model, so more
    # bots means more CPU contention (not more real diversity of opinion)
    # and a real risk of blowing past this function's maxDuration. Floor of
    # 2 (not 1) to keep the ensemble's compare/score-candidates step meaningful.
    if request.local_only:
        bot_count = min(bot_count, 2)

    privacy_redaction = request.privacy_redaction if request.privacy_redaction is not None else PRIVACY_REDACTION
    # Deep Review itself stays a paid-plan perk gated entirely on the Next.js
    # side (DEEP_REVIEW_PLANS) -- mode=="deep" MUST NOT grant it here. route.ts
    # forwards `mode` unconditionally to every caller regardless of plan (only
    # the bot_count bump above is meant to be ungated), so deriving
    # deep_review from mode here would let any free-tier/anonymous caller get
    # the paid feature for free just by setting mode="deep" -- this isn't a
    # hypothetical, it was confirmed live in production. request.deep_review
    # alone (already gated server-side by route.ts's DEEP_REVIEW_PLANS check
    # before it's ever set to true) is the only legitimate source of truth.
    deep_review_effective = bool(request.deep_review)
    latency_limit = _latency_limit_seconds(request)

    try:
        start = time.perf_counter()
        refined_prompt = maybe_refine_prompt(request.prompt)
        sources = source_index.retrieve(refined_prompt, top_k=request.top_k or 6)
        provider_failures: List[Dict[str, str]] = []
        analysis: Dict[str, Any] = {}
        answer, candidates, token_savings, confidence_score = build_ensemble_answer(
            providers=request_providers,
            history=[],
            user_input=refined_prompt,
            sources=sources,
            bot_count=bot_count,
            privacy_redaction=privacy_redaction,
            deep_review=deep_review_effective,
            failures_out=provider_failures,
            analysis_out=analysis,
            provider_timeout_seconds=latency_limit,
            # Drives token_optimizer's context budgets: Fast trims harder than
            # Deep. Passed separately from bot_count even though both derive
            # from mode, because they tune opposite ends of the same cost --
            # bot_count is how many calls, this is how big each one is.
            mode=mode,
        )
        latency_ms = (time.perf_counter() - start) * 1000

        # Real per-query token accounting (not a guess): the optimized
        # context each bot actually received, times how many bots ran, plus
        # every candidate's output and the final synthesized answer.
        context_tokens = token_savings.get("tokens_after", 0) * bot_count
        output_tokens = sum(estimate_tokens(c.text) for c in candidates) + estimate_tokens(answer)
        total_tokens = context_tokens + output_tokens
        emissions_g = round(total_tokens / 1000 * CARBON_G_PER_1K_TOKENS, 4)
        carbon_saved_g = round(token_savings.get("tokens_saved", 0) / 1000 * CARBON_G_PER_1K_TOKENS, 4)
        providers_used = sorted({c.provider_name for c in candidates})

        # Cheap, side-effect-free re-classification purely for display -- the
        # actual routing decision (which already ran, and logged, inside
        # build_ensemble_answer) isn't threaded back through its return value
        # since that would change a signature other callers (ai_client_ui.py,
        # ai_client_app.py, ai_client_test_ui.py, tests/) depend on.
        from prompt_router import classify_prompt

        classification = classify_prompt(refined_prompt)

        # Set on the injected Response rather than returning a JSONResponse:
        # FastAPI merges these headers into the serialised QueryResponse, so
        # the handler keeps its response_model validation.
        response.headers["x-multillm-decision"] = _decision_header(
            mode,
            bot_count,
            routing={"category": classification.category, "confidence": classification.confidence},
            providers_used=providers_used,
        )

        return QueryResponse(
            answer=answer,
            candidates=[
                CandidateResponse(
                    bot_name=c.bot_name,
                    provider_name=c.provider_name,
                    source_score=c.source_score,
                    bias_score=c.bias_score,
                    clarity_score=c.clarity_score,
                    total_score=c.total_score,
                    text=c.text,
                )
                for c in candidates
            ],
            sources=[{"source_id": s.source_id, "path": str(s.path), "text": s.text[:200]} for s in sources],
            metrics={
                "source_support": (
                    round(sum(c.source_score for c in candidates) / len(candidates), 3) if candidates else 0
                ),
                "bias": round(sum(c.bias_score for c in candidates) / len(candidates), 3) if candidates else 0,
                "clarity": round(sum(c.clarity_score for c in candidates) / len(candidates), 3) if candidates else 0,
                "top_score": round(candidates[0].total_score, 3) if candidates else 0,
                "latency_ms": round(latency_ms, 1),
                "carbon_saved_g": carbon_saved_g,
                "emissions_g": emissions_g,
            },
            provider_status=format_provider_status(request_providers),
            providers_used=providers_used,
            refined_prompt=refined_prompt if refined_prompt != request.prompt else None,
            token_savings=token_savings,
            confidence_score=confidence_score,
            analysis=analysis or None,
            request_id=request_id,
            routing={"category": classification.category, "confidence": classification.confidence, "mode": mode},
            provider_failures=provider_failures,
        )
    except NoRemoteProviderAnsweredError as e:
        logger.warning("request %s: %s", request_id, e)
        raise HTTPException(status_code=503, detail=f"{e} (request_id={request_id})")
    except Exception as e:
        # The caller's own max_latency_ms was too tight for every model: that
        # is their request, not a fault, so report it as one and keep it out of
        # Sentry. (400 reaches the Next layer as INVALID_REQUEST with this text.)
        if latency_limit is not None and isinstance(e, AllProvidersTimedOutError):
            logger.info("request %s: %s", request_id, e)
            raise HTTPException(status_code=400, detail=_latency_limit_message(request, latency_limit))
        logger.error("request %s failed: %s", request_id, e)
        sentry_sdk.capture_exception(e)
        raise HTTPException(status_code=500, detail=f"{e} (request_id={request_id})")


# The routing decision already rides in the JSON body's `routing` field, but a
# body is not always inspectable: the SSE path's body is a token stream, and
# proxy/CDN/access logs routinely record headers and nothing else. Mirroring
# the decision into a response header makes "why did this query fan out the
# way it did" answerable from a log line, which is what debugging a bad route
# in production actually looks like.
#
# Header values must stay single-line US-ASCII, so every interpolated value is
# sanitised; provider names are joined with "+" rather than "," so the value
# can't be mistaken for a comma-separated header list.
def _header_safe(value: Any) -> str:
    cleaned = "".join(ch for ch in str(value) if 32 <= ord(ch) < 127 and ch not in ";,")
    return cleaned.strip() or "?"


def _decision_header(
    mode: str,
    bot_count: int,
    routing: Optional[Dict[str, Any]] = None,
    providers_used: Optional[List[str]] = None,
) -> str:
    """Build the x-multillm-decision value.

    `routing` is omitted on the streaming path: classification happens inside
    the ensemble, on the *refined* prompt, and the header has to be written
    before the first byte of the stream. Rather than classify the raw prompt
    here and risk a header that contradicts the body, the stream's header
    carries only what is genuinely settled up front (mode, bot_count) and the
    full decision stays in the final "done" event's `routing`.
    """
    parts = [f"mode={_header_safe(mode)}", f"bots={int(bot_count)}"]
    if routing:
        parts.append(f"category={_header_safe(routing.get('category', '?'))}")
        try:
            parts.append(f"confidence={float(routing.get('confidence', 0)):.2f}")
        except (TypeError, ValueError):
            parts.append("confidence=?")
    if providers_used:
        parts.append("providers=" + "+".join(_header_safe(p) for p in providers_used))
    return "; ".join(parts)


def _candidate_to_dict(c: Any) -> Dict[str, Any]:
    return {
        "bot_name": c.bot_name,
        "provider_name": c.provider_name,
        "source_score": c.source_score,
        "bias_score": c.bias_score,
        "clarity_score": c.clarity_score,
        "total_score": c.total_score,
        "text": c.text,
    }


class CheckRequest(BaseModel):
    """Check mode (see check_engine.py): verify a pasted draft claim by claim."""

    draft: str
    # [{"label": "...", "text": "..."}]; validated and bounded in check_engine.
    sources: Optional[List[Dict[str, str]]] = None
    verifiers: Optional[int] = None
    privacy_redaction: Optional[bool] = None
    # Same meaning as on QueryRequest: decided on the Next.js side, never by the caller.
    provider_keys: Optional[Dict[str, List[str]]] = None
    key_policy: Optional[str] = Field(default_factory=lambda: DEFAULT_KEY_POLICY)
    providers_only: Optional[List[str]] = None


@app.post("/api/check")
async def check_draft(request: CheckRequest, http_request: Request):
    request_id = getattr(http_request.state, "request_id", None) or str(uuid.uuid4())
    # Reuse the query route's provider resolution (BYO keys, key policy,
    # providers_only) so the two can never disagree about whose keys are used.
    check_providers = _resolve_request_providers(
        QueryRequest(
            prompt="check",
            provider_keys=request.provider_keys,
            key_policy=request.key_policy,
            providers_only=request.providers_only,
        )
    )
    redaction = PRIVACY_REDACTION if request.privacy_redaction is None else request.privacy_redaction
    started = time.time()
    try:
        result = await run_in_threadpool(
            run_check,
            request.draft,
            request.sources,
            check_providers,
            request.verifiers,
            redaction,
            redact_sensitive,
        )
    except CheckInputError as e:
        # The caller's input, not a fault: no Sentry.
        raise HTTPException(status_code=400, detail=str(e))
    except CheckUnavailableError as e:
        logger.warning("check %s: %s", request_id, e)
        raise HTTPException(status_code=503, detail=f"{e} (request_id={request_id})")
    except Exception as e:
        logger.error("check %s failed: %s", request_id, e)
        sentry_sdk.capture_exception(e)
        raise HTTPException(status_code=500, detail=f"{e} (request_id={request_id})")

    return {**result, "request_id": request_id, "latency_ms": round((time.time() - started) * 1000, 1)}


@app.post("/api/query/stream")
async def query_ensemble_stream(request: QueryRequest, http_request: Request):
    """SSE variant of /api/query (Feature 2): streams the synthesis step's
    tokens as they arrive instead of waiting for the full pipeline. Every
    event is a `data: {...}\\n\\n` line; the final "done" event carries the
    same shape /api/query returns in one shot (metrics, candidates, sources,
    routing), so a caller that only wants the end state can ignore every
    event until that one."""
    request_id = getattr(http_request.state, "request_id", None) or str(uuid.uuid4())
    request_providers = _resolve_request_providers(request)

    bot_count = request.bot_count or BOT_COUNT
    bot_count = max(2, min(MAX_PARALLEL_BOTS, bot_count))
    mode = request.mode if request.mode in ("fast", "deep") else "fast"
    # See the matching comments in query_ensemble() above.
    if mode == "deep" and request.bot_count is None:
        bot_count = MAX_PARALLEL_BOTS
    if request.local_only:
        bot_count = min(bot_count, 2)
    privacy_redaction = request.privacy_redaction if request.privacy_redaction is not None else PRIVACY_REDACTION
    deep_review_effective = bool(request.deep_review)
    latency_limit = _latency_limit_seconds(request)

    async def event_source():
        start = time.perf_counter()
        try:
            refined_prompt = maybe_refine_prompt(request.prompt)
            sources = source_index.retrieve(refined_prompt, top_k=request.top_k or 6)

            for event in build_ensemble_answer_stream(
                providers=request_providers,
                history=[],
                user_input=refined_prompt,
                sources=sources,
                bot_count=bot_count,
                privacy_redaction=privacy_redaction,
                deep_review=deep_review_effective,
                mode=mode,
                provider_timeout_seconds=latency_limit,
            ):
                if event["event"] != "done":
                    yield f"data: {json.dumps(event)}\n\n"
                    continue

                latency_ms = (time.perf_counter() - start) * 1000
                candidates = event["candidates"]
                answer = event["answer"]
                token_savings = event["token_savings"]
                context_tokens = token_savings.get("tokens_after", 0) * bot_count
                output_tokens = sum(estimate_tokens(c.text) for c in candidates) + estimate_tokens(answer)
                total_tokens = context_tokens + output_tokens
                emissions_g = round(total_tokens / 1000 * CARBON_G_PER_1K_TOKENS, 4)
                carbon_saved_g = round(token_savings.get("tokens_saved", 0) / 1000 * CARBON_G_PER_1K_TOKENS, 4)
                providers_used = sorted({c.provider_name for c in candidates})

                payload = {
                    "event": "done",
                    "answer": answer,
                    "candidates": [_candidate_to_dict(c) for c in candidates],
                    "sources": [{"source_id": s.source_id, "path": str(s.path), "text": s.text[:200]} for s in sources],
                    "metrics": {
                        "source_support": (
                            round(sum(c.source_score for c in candidates) / len(candidates), 3) if candidates else 0
                        ),
                        "bias": (
                            round(sum(c.bias_score for c in candidates) / len(candidates), 3) if candidates else 0
                        ),
                        "clarity": (
                            round(sum(c.clarity_score for c in candidates) / len(candidates), 3) if candidates else 0
                        ),
                        "top_score": round(candidates[0].total_score, 3) if candidates else 0,
                        "latency_ms": round(latency_ms, 1),
                        "carbon_saved_g": carbon_saved_g,
                        "emissions_g": emissions_g,
                    },
                    "provider_status": format_provider_status(request_providers),
                    "providers_used": providers_used,
                    "refined_prompt": refined_prompt if refined_prompt != request.prompt else None,
                    "token_savings": token_savings,
                    "confidence_score": event.get("confidence_score"),
                    "analysis": event.get("analysis"),
                    "routing": {**(event.get("routing") or {}), "mode": mode},
                    "provider_failures": event.get("provider_failures", []),
                    "request_id": request_id,
                }
                yield f"data: {json.dumps(payload)}\n\n"
        except NoRemoteProviderAnsweredError as e:
            # Mirror /api/query's own handling of this case (a clean, specific
            # refusal) instead of falling into the generic except below --
            # otherwise this one failure mode reads identically to any other
            # internal error on the streaming path, even though the
            # non-streaming endpoint treats it as its own distinct case.
            logger.warning("stream request %s: %s", request_id, e)
            yield f"data: {json.dumps({'event': 'error', 'code': 'no_remote_provider_answered', 'detail': str(e), 'request_id': request_id})}\n\n"
        except Exception as e:
            if latency_limit is not None and isinstance(e, AllProvidersTimedOutError):
                # The stream has already started, so this is an event rather than
                # an HTTP 400. Same reasoning as the non-streaming path: the
                # caller's own limit, not a fault, so nothing goes to Sentry.
                logger.info("stream request %s: %s", request_id, e)
                payload = {"event": "error", "code": "latency_limit", "detail": _latency_limit_message(request, latency_limit), "request_id": request_id}
                yield "data: " + json.dumps(payload) + "\n\n"
                return
            logger.error("stream request %s failed: %s", request_id, e)
            # This generator never re-raises (it yields an SSE error event and
            # ends normally instead), so Sentry's FastAPI auto-instrumentation
            # never sees this failure unless reported explicitly here.
            sentry_sdk.capture_exception(e)
            yield f"data: {json.dumps({'event': 'error', 'detail': str(e), 'request_id': request_id})}\n\n"

    return StreamingResponse(
        event_source(),
        media_type="text/event-stream",
        headers={
            "x-request-id": request_id,
            "Cache-Control": "no-cache, no-transform",
            "x-multillm-decision": _decision_header(mode, bot_count),
        },
    )


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "providers": len(providers),
        "sources": len(source_index.loaded_files),
        "provider_status": format_provider_status(providers),
    }


@app.post("/api/reload-sources")
async def reload_sources():
    global source_index
    source_index = SourceIndex(SOURCES_DIR)
    source_index.refresh()
    return {"status": "ok", "files": len(source_index.loaded_files), "chunks": len(source_index.chunks)}

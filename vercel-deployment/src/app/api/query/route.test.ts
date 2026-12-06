import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  authenticateApiKey: vi.fn(),
  getProfile: vi.fn(),
  getApiKeys: vi.fn(),
  getClientProject: vi.fn(),
  incrementApiKeyUsage: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  decryptApiKey: vi.fn(),
  insertQuery: vi.fn(),
  recordQueryError: vi.fn(),
  getTeamContext: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({
  getAuthenticatedUserId: mocks.getAuthenticatedUserId,
}));
vi.mock("@/lib/apiKeyAuth", () => ({
  authenticateApiKey: mocks.authenticateApiKey,
}));
vi.mock("@/lib/supabase/services", () => ({
  getProfile: mocks.getProfile,
  getApiKeys: mocks.getApiKeys,
  getClientProject: mocks.getClientProject,
  incrementApiKeyUsage: mocks.incrementApiKeyUsage,
  recordQueryError: mocks.recordQueryError,
}));
vi.mock("@/lib/supabase/client", () => ({
  createServerSupabaseClient: () => ({
    from: () => ({ insert: mocks.insertQuery }),
  }),
}));
vi.mock("@/lib/rateLimiter", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getClientIp: mocks.getClientIp,
}));
vi.mock("@/lib/encryption", () => ({
  decryptApiKey: mocks.decryptApiKey,
}));
vi.mock("@/lib/supabase/team", () => ({
  getTeamContext: mocks.getTeamContext,
}));

import { POST } from "./route";
import { __clearKvMemory } from "@/lib/kv";
import { BackendNotConfiguredError } from "@/lib/backendConfig";

const KEY_ROW = { id: "k1", provider: "groq", encrypted_key: "enc" };

const BASE_PROFILE = {
  id: "user-1",
  email: "user@example.com",
  name: "Test User",
  plan: "free" as const,
  is_active: true,
  local_only_mode: false,
  default_mode: "fast" as const,
  enabled_skills: ["general"],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function postRequest(body: unknown) {
  return new NextRequest("http://localhost:3000/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/query", () => {
  beforeEach(() => {
    // Most of this file exercises local_only, so default to a deployment that ships the
    // local model; the "unavailable" block below switches it back off.
    vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY_AVAILABLE", "1");
    vi.clearAllMocks();
    // Rate-limit counters live in module memory; start clean.
    __clearKvMemory();
    mocks.authenticateApiKey.mockResolvedValue(null);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE });
    // BYOK: every non-local request needs the account to hold a provider key.
    mocks.getApiKeys.mockResolvedValue([KEY_ROW]);
    mocks.decryptApiKey.mockResolvedValue("customer-groq-key");
    mocks.getClientProject.mockResolvedValue(null);
    mocks.getClientIp.mockReturnValue("127.0.0.1");
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.insertQuery.mockResolvedValue({ data: null, error: null });
    mocks.getTeamContext.mockImplementation(async (userId: string) => ({ tenantId: userId, role: "owner" }));
    mocks.recordQueryError.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("rejects a request with no prompt", async () => {
    const res = await POST(postRequest({ prompt: "" }));
    expect(res.status).toBe(400);
  });

  it("falls back to a 503 ENSEMBLE_UNAVAILABLE response when the Python ensemble is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")),
    );

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.code).toBe("ENSEMBLE_UNAVAILABLE");
  });

  it("answers 503 BACKEND_NOT_CONFIGURED (JSON, not an empty 500) when the database is not configured", async () => {
    mocks.authenticateApiKey.mockRejectedValue(new BackendNotConfiguredError(["SUPABASE_SERVICE_ROLE_KEY"]));
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("BACKEND_NOT_CONFIGURED");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("treats an anonymous local-only caller as the free tier: strict rate limit, no Deep Review", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    mocks.getProfile.mockResolvedValue(null);
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: "ok", candidates: [], sources: [], providers_used: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchSpy);

    await POST(postRequest({ prompt: "hello", deep_review: true, local_only: true }));

    expect(mocks.checkRateLimit).toHaveBeenCalledWith(expect.objectContaining({ tier: "free", identityKey: undefined }));
    const sent = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sent.deep_review).toBeUndefined();
  });

  it("rejects a deactivated account with 403, without ever calling the ensemble", async () => {
    mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, is_active: false });
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("answers 402 NO_PROVIDER_KEYS when the account has no provider keys, without calling the ensemble", async () => {
    mocks.getApiKeys.mockResolvedValue([]);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(402);
    expect(json.code).toBe("NO_PROVIDER_KEYS");
    expect(json.error).toMatch(/provider key/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("answers 402 NO_PROVIDER_KEYS for an anonymous caller (there is no platform pool to fall back on)", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    mocks.getProfile.mockResolvedValue(null);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(402);
    expect((await res.json()).code).toBe("NO_PROVIDER_KEYS");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns 429 with a Retry-After header when rate limited", async () => {
    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 42 });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
  });

  it("forwards the ensemble's x-multillm-decision header to the caller", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ "x-multillm-decision": "mode=fast; bots=2; category=code" }),
        json: async () => ({
          answer: "The answer.",
          candidates: [],
          sources: [],
          metrics: { top_score: 0.9, latency_ms: 10 },
          providers_used: [],
        }),
      })
    );

    const res = await POST(postRequest({ prompt: "why am I getting this traceback" }));

    expect(res.status).toBe(200);
    expect(res.headers.get("x-multillm-decision")).toBe("mode=fast; bots=2; category=code");
  });

  it("answers normally when the ensemble response carries no headers at all", async () => {
    // Regression guard: reading the header unguarded threw on any response
    // without a spec-complete headers object, turning a perfectly good
    // ensemble answer into a 503. Observability metadata must never be able
    // to fail the query.
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          answer: "The answer.",
          candidates: [],
          sources: [],
          metrics: { top_score: 0.9, latency_ms: 10 },
          providers_used: [],
        }),
      })
    );

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(200);
    expect((await res.json()).answer).toBe("The answer.");
    expect(res.headers.get("x-multillm-decision")).toBeNull();
  });

  it("suggests signing up when the anonymous global daily cap is hit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 3600, reason: "anon_daily_cap" });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(429);
    expect(json.code).toBe("anon_daily_cap");
    expect(json.error).toMatch(/sign up/i);
  });

  it("returns a real answer from the user's own keys, forwarding them with key_policy byok_only", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: "The answer.",
        candidates: [{ provider_name: "openai", model: "gpt-4o-mini" }],
        sources: [],
        metrics: { top_score: 0.9, latency_ms: 1200 },
        providers_used: ["openai"],
      }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.answer).toBe("The answer.");
    expect(json._source).toBe("python-ensemble");
    expect(json.provider_source).toBe("own_keys");
    const sent = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sent.key_policy).toBe("byok_only");
    expect(sent.provider_keys).toEqual({ groq: ["customer-groq-key"] });
  });

  it("answers 503 when the ensemble call fails, and records the error against the account", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")));

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(503);
    expect(mocks.recordQueryError).toHaveBeenCalledWith("user-1", "ensemble_unavailable");
  });

  describe("stream: true (Feature 2)", () => {
    function sseResponse(events: Record<string, unknown>[], headers?: Record<string, string>) {
      const body = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
      return {
        ok: true,
        // Omitted entirely when not supplied, so the other callers keep
        // exercising the "upstream sent no headers at all" path.
        ...(headers ? { headers: new Headers(headers) } : {}),
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(body));
            controller.close();
          },
        }),
      };
    }

    it("proxies the Python ensemble's SSE endpoint instead of the JSON one", async () => {
      const fetchSpy = vi.fn().mockResolvedValue(
        sseResponse([
          { event: "status", stage: "synthesizing" },
          { event: "done", answer: "Streamed answer.", candidates: [], sources: [], metrics: { top_score: 0.8 } },
        ])
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", stream: true }));

      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("text/event-stream");
      expect(fetchSpy.mock.calls[0][0]).toMatch(/\/api\/query\/stream$/);

      const text = await res.text();
      expect(text).toContain('"stage":"synthesizing"');
      expect(text).toContain("Streamed answer.");
    });

    it("copies the ensemble's x-multillm-decision header onto the stream", async () => {
      // On this path the body is a token stream, so the header is the only
      // place a log can learn how the query was routed.
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          sseResponse([{ event: "done", answer: "a", candidates: [], sources: [], metrics: {} }], {
            "x-multillm-decision": "mode=fast; bots=4",
          })
        )
      );

      const res = await POST(postRequest({ prompt: "hello", stream: true }));

      expect(res.status).toBe(200);
      expect(res.headers.get("x-multillm-decision")).toBe("mode=fast; bots=4");
    });

    it("still streams when the ensemble sends no decision header", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          sseResponse([{ event: "done", answer: "a", candidates: [], sources: [], metrics: {} }])
        )
      );

      const res = await POST(postRequest({ prompt: "hello", stream: true }));

      expect(res.status).toBe(200);
      expect(res.headers.get("x-multillm-decision")).toBeNull();
    });

    it("records query history and API-key usage from the final 'done' event once the stream ends", async () => {
      const recordUsage = vi.fn().mockResolvedValue(undefined);
      mocks.authenticateApiKey.mockResolvedValue({ userId: "user-1", tier: "pro", keyId: "key-1", recordUsage });
      const fetchSpy = vi.fn().mockResolvedValue(
        sseResponse([
          {
            event: "done",
            answer: "Streamed answer.",
            candidates: [{ provider_name: "Groq (OpenAI API)" }],
            sources: [],
            metrics: { top_score: 0.8, latency_ms: 500, carbon_saved_g: 0.1, emissions_g: 0.01 },
            providers_used: ["Groq (OpenAI API)"],
          },
        ])
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", stream: true }));
      await res.text(); // drain the stream so the post-close accounting runs

      expect(recordUsage).toHaveBeenCalled();
      expect(mocks.insertQuery).toHaveBeenCalledWith(
        expect.objectContaining({ answer: "Streamed answer.", top_provider: "Groq (OpenAI API)" })
      );
      // The streaming path records the same cost estimate as the non-streaming one.
      const insertedRecord = mocks.insertQuery.mock.calls[0][0];
      expect(insertedRecord.estimated_cost_usd).toBeGreaterThan(0);
    });

    it("falls back to a 503 ENSEMBLE_UNAVAILABLE response when the stream endpoint is unreachable", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")));

      const res = await POST(postRequest({ prompt: "hello", stream: true }));
      const json = await res.json();

      expect(res.status).toBe(503);
      expect(json.code).toBe("ENSEMBLE_UNAVAILABLE");
    });
  });

  describe("local_only (Feature 4)", () => {
    function jsonResponse(body: Record<string, unknown>) {
      return { ok: true, json: async () => body };
    }

    it("forwards local_only to the Python ensemble when requested per-request", async () => {
      const fetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Local answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", local_only: true }));

      expect(res.status).toBe(200);
      const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
      expect(sentBody.local_only).toBe(true);
      // Skips BYO-key loading entirely -- nothing would use the keys.
      expect(mocks.getApiKeys).not.toHaveBeenCalled();
    });

    it("forwards local_only when it's the user's saved profile preference, even with no per-request flag", async () => {
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, local_only_mode: true });
      const fetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Local answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello" }));

      expect(res.status).toBe(200);
      const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
      expect(sentBody.local_only).toBe(true);
    });

    it("needs no provider keys, and never loads or decrypts any", async () => {
      mocks.getApiKeys.mockResolvedValue([]);
      const fetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Local answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", local_only: true }));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.provider_source).toBe("local_only");
      expect(mocks.decryptApiKey).not.toHaveBeenCalled();
      expect(JSON.parse(fetchSpy.mock.calls[0][1].body).provider_keys).toBeUndefined();
    });
  });

  describe("local_only unavailable (default deployment)", () => {
    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY_AVAILABLE", "");
    });

    it("refuses an explicit local_only request with 400 LOCAL_ONLY_UNAVAILABLE and calls nothing", async () => {
      const fetchSpy = vi.fn();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", local_only: true }));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.code).toBe("LOCAL_ONLY_UNAVAILABLE");
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("ignores a saved local_only_mode profile preference and runs a normal BYOK query", async () => {
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, local_only_mode: true });
      const fetchSpy = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ answer: "ok", candidates: [], sources: [], metrics: {} }),
      });
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello" }));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.provider_source).toBe("own_keys");
      expect(JSON.parse(fetchSpy.mock.calls[0][1].body).local_only).toBeUndefined();
    });

    it("does not suggest local_only in the anonymous 402 message", async () => {
      mocks.getAuthenticatedUserId.mockResolvedValue(null);
      mocks.getProfile.mockResolvedValue(null);
      vi.stubGlobal("fetch", vi.fn());

      const res = await POST(postRequest({ prompt: "hello" }));
      const json = await res.json();

      expect(res.status).toBe(402);
      expect(json.error).not.toMatch(/local_only/i);
    });
  });

  describe("mode (Phase 1)", () => {
    function jsonResponse(body: Record<string, unknown>) {
      return { ok: true, json: async () => body };
    }

    it("forwards mode='deep' to the Python ensemble when requested per-request", async () => {
      const fetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Deep answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", mode: "deep" }));

      expect(res.status).toBe(200);
      const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
      expect(sentBody.mode).toBe("deep");
    });

    it("forwards mode='deep' when it's the user's saved default_mode, even with no per-request flag", async () => {
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, default_mode: "deep" });
      const fetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Deep answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello" }));

      expect(res.status).toBe(200);
      const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
      expect(sentBody.mode).toBe("deep");
    });

    it("passes mode through regardless of plan, but only unlocks Deep Review for a paid plan", async () => {
      // Free plan: mode forwarded, but deep_review stays gated off.
      const freeFetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Deep answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", freeFetchSpy);

      const freeRes = await POST(postRequest({ prompt: "hello", mode: "deep" }));

      expect(freeRes.status).toBe(200);
      const freeBody = JSON.parse(freeFetchSpy.mock.calls[0][1].body);
      expect(freeBody.mode).toBe("deep");
      expect(freeBody.deep_review).toBeFalsy();

      // Pro plan: same mode='deep' request now also gets Deep Review. A paid
      // account runs on its own provider keys, so give it one.
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro" });
      mocks.getApiKeys.mockResolvedValue([{ id: "k1", provider: "groq", encrypted_key: "enc" }]);
      mocks.decryptApiKey.mockResolvedValue("customer-groq-key");
      const proFetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Deep answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", proFetchSpy);

      const proRes = await POST(postRequest({ prompt: "hello", mode: "deep" }));

      expect(proRes.status).toBe(200);
      const proBody = JSON.parse(proFetchSpy.mock.calls[0][1].body);
      expect(proBody.mode).toBe("deep");
      expect(proBody.deep_review).toBe(true);
    });
  });

  describe("routing constraints", () => {
    function okResponse() {
      return {
        ok: true,
        status: 200,
        json: async () => ({ answer: "Hi.", candidates: [], sources: [], metrics: {} }),
      };
    }

    it("forwards a valid providers_only / max_cost_usd / max_latency_ms to the ensemble", async () => {
      const fetchSpy = vi.fn().mockResolvedValue(okResponse());
      vi.stubGlobal("fetch", fetchSpy);

      await POST(
        postRequest({ prompt: "hello", providers_only: ["gemini"], max_cost_usd: 0.01, max_latency_ms: 5000 })
      );

      const sent = JSON.parse(fetchSpy.mock.calls[0][1].body);
      expect(sent.providers_only).toEqual(["gemini"]);
      expect(sent.max_cost_usd).toBe(0.01);
      expect(sent.max_latency_ms).toBe(5000);
    });

    it("drops non-string providers_only entries and non-positive or non-numeric limits", async () => {
      const fetchSpy = vi.fn().mockResolvedValue(okResponse());
      vi.stubGlobal("fetch", fetchSpy);

      await POST(
        postRequest({ prompt: "hello", providers_only: ["gemini", 42, null], max_cost_usd: -1, max_latency_ms: "fast" })
      );

      const sent = JSON.parse(fetchSpy.mock.calls[0][1].body);
      expect(sent.providers_only).toEqual(["gemini"]);
      expect(sent).not.toHaveProperty("max_cost_usd");
      expect(sent).not.toHaveProperty("max_latency_ms");
    });

    it("does not send an empty providers_only list", async () => {
      const fetchSpy = vi.fn().mockResolvedValue(okResponse());
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "hello", providers_only: [] }));

      expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).not.toHaveProperty("providers_only");
    });

    it("surfaces an ensemble 400 as 400 INVALID_REQUEST with the reason, not as a 503 outage", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status: 400,
          json: async () => ({ detail: "None of the requested providers (['nope']) are available." }),
        })
      );

      const res = await POST(postRequest({ prompt: "hello", providers_only: ["nope"] }));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.code).toBe("INVALID_REQUEST");
      expect(json.error).toMatch(/requested providers/);
      expect(mocks.recordQueryError).not.toHaveBeenCalled();
    });

    it("still reports a 5xx from the ensemble as 503 ENSEMBLE_UNAVAILABLE", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => ({}) })
      );

      const res = await POST(postRequest({ prompt: "hello" }));

      expect(res.status).toBe(503);
      expect((await res.json()).code).toBe("ENSEMBLE_UNAVAILABLE");
    });

    it("surfaces a streaming-path ensemble 400 as 400 INVALID_REQUEST too", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status: 400,
          json: async () => ({ detail: "None of the requested providers are available." }),
        })
      );

      const res = await POST(postRequest({ prompt: "hello", stream: true, providers_only: ["nope"] }));

      expect(res.status).toBe(400);
      expect((await res.json()).code).toBe("INVALID_REQUEST");
    });
  });

  describe("query_id (history lookup)", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const okEnsemble = () => ({
      ok: true,
      status: 200,
      json: async () => ({ answer: "Hi.", candidates: [], sources: [], metrics: {} }),
    });

    it("saves the query under a generated id and returns that id in the body and header", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okEnsemble()));

      const res = await POST(postRequest({ prompt: "hello" }));
      const json = await res.json();

      expect(json.query_id).toMatch(UUID);
      expect(res.headers.get("x-multillm-query-id")).toBe(json.query_id);
      // The very same id is what was written to history.
      expect(mocks.insertQuery).toHaveBeenCalledWith(expect.objectContaining({ id: json.query_id }));
    });

    it("gives each request its own id, distinct from the request id", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okEnsemble()));

      const a = await (await POST(postRequest({ prompt: "one" }))).json();
      const b = await (await POST(postRequest({ prompt: "two" }))).json();

      expect(a.query_id).not.toBe(b.query_id);
      expect(a.query_id).not.toBe(a.request_id);
    });

    it("returns query_id null and no header for an anonymous request, which is not saved", async () => {
      mocks.getAuthenticatedUserId.mockResolvedValue(null);
      mocks.getProfile.mockResolvedValue(null);
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okEnsemble()));

      // Anonymous callers can only use the keyless local-only mode.
      const res = await POST(postRequest({ prompt: "hello", local_only: true }));
      const json = await res.json();

      expect(json.query_id).toBeNull();
      expect(res.headers.get("x-multillm-query-id")).toBeNull();
      expect(mocks.insertQuery).not.toHaveBeenCalled();
    });

    it("withholds the id when saving fails, so callers never get one that 404s", async () => {
      mocks.insertQuery.mockResolvedValue({ data: null, error: { message: "db down" } });
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okEnsemble()));

      const res = await POST(postRequest({ prompt: "hello" }));
      const json = await res.json();

      expect(res.status).toBe(200); // a failed save never fails the answer
      expect(json.answer).toBe("Hi.");
      expect(json.query_id).toBeNull();
      expect(res.headers.get("x-multillm-query-id")).toBeNull();
    });

    it("sends the id as a header on the streaming path and saves under the same id", async () => {
      const body = `data: ${JSON.stringify({ event: "done", answer: "a", candidates: [], sources: [], metrics: {} })}\n\n`;
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          body: new ReadableStream({
            start(c) {
              c.enqueue(new TextEncoder().encode(body));
              c.close();
            },
          }),
        })
      );

      const res = await POST(postRequest({ prompt: "hello", stream: true }));
      const headerId = res.headers.get("x-multillm-query-id");
      await res.text(); // drain so the post-stream save runs

      expect(headerId).toMatch(UUID);
      expect(mocks.insertQuery).toHaveBeenCalledWith(expect.objectContaining({ id: headerId }));
    });
  });

  describe("team tenant resolution", () => {
    function jsonResponse(body: unknown) {
      return { ok: true, json: async () => body };
    }

    it("uses the team owner's tenant keys and saves a member's query against it, tagging actor_id with the real caller", async () => {
      mocks.getAuthenticatedUserId.mockResolvedValue("member-1");
      mocks.getTeamContext.mockResolvedValue({ tenantId: "owner-1", role: "member" });
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          jsonResponse({ answer: "Hi.", candidates: [], sources: [], metrics: {} })
        )
      );

      const res = await POST(postRequest({ prompt: "hello" }));

      expect(res.status).toBe(200);
      expect(mocks.getProfile).toHaveBeenCalledWith("owner-1");
      expect(mocks.getApiKeys).toHaveBeenCalledWith("owner-1");
      expect(mocks.insertQuery).toHaveBeenCalledWith(
        expect.objectContaining({ user_id: "owner-1", actor_id: "member-1" })
      );
    });

    it("sets actor_id to the owner's own id for a solo (non-team) account, not null", async () => {
      mocks.getTeamContext.mockResolvedValue({ tenantId: "user-1", role: "owner" });
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          jsonResponse({ answer: "Hi.", candidates: [], sources: [], metrics: {} })
        )
      );

      await POST(postRequest({ prompt: "hello" }));

      expect(mocks.insertQuery).toHaveBeenCalledWith(
        expect.objectContaining({ user_id: "user-1", actor_id: "user-1" })
      );
    });
  });

  describe("bring your own keys", () => {
    const OK = { answer: "Merged answer.", candidates: [], sources: [], metrics: {}, provider_failures: [] };
    const okFetch = () =>
      vi.fn().mockResolvedValue({ ok: true, json: async () => OK, headers: new Headers() });
    const sent = (spy: ReturnType<typeof vi.fn>, call = 0) => JSON.parse(spy.mock.calls[call][1].body);

    it("runs every plan on the account's own keys only, never a platform pool", async () => {
      for (const plan of ["free", "pro", "enterprise"] as const) {
        mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan });
        const fetchSpy = okFetch();
        vi.stubGlobal("fetch", fetchSpy);

        const res = await POST(postRequest({ prompt: `question for ${plan}` }));

        expect(res.status).toBe(200);
        expect(sent(fetchSpy).key_policy).toBe("byok_only");
        expect(sent(fetchSpy).provider_keys).toEqual({ groq: ["customer-groq-key"] });
        expect((await res.json()).provider_source).toBe("own_keys");
      }
    });

    it("groups several stored keys by provider", async () => {
      mocks.getApiKeys.mockResolvedValue([KEY_ROW, { id: "k2", provider: "openai", encrypted_key: "enc2" }]);
      mocks.decryptApiKey.mockImplementation(async (enc: string) => `plain-${enc}`);
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "two providers" }));

      expect(sent(fetchSpy).provider_keys).toEqual({ groq: ["plain-enc"], openai: ["plain-enc2"] });
    });

    it("sends key_policy byok_only on the streaming path too", async () => {
      const body = "data: " + JSON.stringify({ event: "done", answer: "a", candidates: [], sources: [], metrics: {} }) + "\n\n";
      const fetchSpy = vi.fn().mockResolvedValue({
        ok: true,
        body: new ReadableStream({
          start(c) {
            c.enqueue(new TextEncoder().encode(body));
            c.close();
          },
        }),
      });
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", stream: true }));
      await res.text();

      expect(sent(fetchSpy).key_policy).toBe("byok_only");
      expect(sent(fetchSpy).provider_keys).toEqual({ groq: ["customer-groq-key"] });
    });

    it("refuses a streaming request with no keys before opening any stream", async () => {
      mocks.getApiKeys.mockResolvedValue([]);
      const fetchSpy = vi.fn();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", stream: true }));

      expect(res.status).toBe(402);
      expect((await res.json()).code).toBe("NO_PROVIDER_KEYS");
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("does not cache: an identical repeat is a fresh provider call", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const first = await POST(postRequest({ prompt: "Same words" }));
      const second = await POST(postRequest({ prompt: "Same words" }));

      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(first.headers.get("x-multillm-cache")).toBeNull();
      expect(second.headers.get("x-multillm-cache")).toBeNull();
    });
  });

  describe("no-logging mode", () => {
    const OK = { answer: "Merged answer.", candidates: [], sources: [], metrics: {}, provider_failures: [] };
    const okFetch = () => vi.fn().mockResolvedValue({ ok: true, json: async () => OK, headers: new Headers() });

    it("saves a normal signed-in query, as the control for the tests below", async () => {
      vi.stubGlobal("fetch", okFetch());
      const json = await (await POST(postRequest({ prompt: "keep this" }))).json();
      expect(mocks.insertQuery).toHaveBeenCalledTimes(1);
      expect(json.query_id).toBeTruthy();
    });

    it("saves nothing and returns no history id when the body says no_log", async () => {
      vi.stubGlobal("fetch", okFetch());
      const res = await POST(postRequest({ prompt: "private", no_log: true }));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(mocks.insertQuery).not.toHaveBeenCalled();
      expect(json.query_id).toBeNull();
      expect(json.no_log).toBe(true);
      expect(res.headers.get("x-multillm-query-id")).toBeNull();
      expect(res.headers.get("x-multillm-no-log")).toBe("1");
    });

    it("honours the header too, for callers that cannot add body fields", async () => {
      vi.stubGlobal("fetch", okFetch());
      const res = await POST(
        new NextRequest("http://localhost:3000/api/query", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-multillm-no-log": "1" },
          body: JSON.stringify({ prompt: "private" }),
        }),
      );
      expect(mocks.insertQuery).not.toHaveBeenCalled();
      expect((await res.json()).no_log).toBe(true);
    });

    it("does not save a streamed answer either", async () => {
      const done = { event: "done", answer: "Streamed.", candidates: [], sources: [], metrics: {}, providers_used: [] };
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          body: new ReadableStream({
            start(c) {
              c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(done)}

`));
              c.close();
            },
          }),
        }),
      );

      const res = await POST(postRequest({ prompt: "private", stream: true, no_log: true }));
      await res.text();

      expect(mocks.insertQuery).not.toHaveBeenCalled();
      expect(res.headers.get("x-multillm-query-id")).toBeNull();
    });
  });
});

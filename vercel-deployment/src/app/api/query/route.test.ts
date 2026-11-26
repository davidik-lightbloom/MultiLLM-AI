import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  authenticateApiKey: vi.fn(),
  getProfile: vi.fn(),
  consumeCredits: vi.fn(),
  getApiKeys: vi.fn(),
  getClientProject: vi.fn(),
  incrementApiKeyUsage: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  decryptApiKey: vi.fn(),
  insertQuery: vi.fn(),
  getTodayProviderSpendUsd: vi.fn(),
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
  consumeCredits: mocks.consumeCredits,
  getApiKeys: mocks.getApiKeys,
  getClientProject: mocks.getClientProject,
  incrementApiKeyUsage: mocks.incrementApiKeyUsage,
  getTodayProviderSpendUsd: mocks.getTodayProviderSpendUsd,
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

const BASE_PROFILE = {
  id: "user-1",
  email: "user@example.com",
  name: "Test User",
  plan: "free" as const,
  credits: 100,
  credits_period_start: "2026-01-01T00:00:00Z",
  plan_expires_at: null as string | null,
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
    vi.clearAllMocks();
    // Pool counters and the response cache live in module memory; start clean.
    __clearKvMemory();
    mocks.authenticateApiKey.mockResolvedValue(null);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE });
    mocks.getApiKeys.mockResolvedValue([]);
    mocks.getClientProject.mockResolvedValue(null);
    mocks.consumeCredits.mockResolvedValue({ success: true, remainingCredits: 99 });
    mocks.getClientIp.mockReturnValue("127.0.0.1");
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.insertQuery.mockResolvedValue({ data: null, error: null });
    mocks.getTeamContext.mockImplementation(async (userId: string) => ({ tenantId: userId, role: "owner" }));
    mocks.getTodayProviderSpendUsd.mockResolvedValue(0);
    mocks.recordQueryError.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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

  it("treats an anonymous caller as the free tier: strict rate limit, no Deep Review", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    mocks.getProfile.mockResolvedValue(null);
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ answer: "ok", candidates: [], sources: [], providers_used: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchSpy);

    await POST(postRequest({ prompt: "hello", deep_review: true }));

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

  it("rejects an expired plan with 402", async () => {
    mocks.getProfile.mockResolvedValue({
      ...BASE_PROFILE,
      plan_expires_at: "2020-01-01T00:00:00Z",
    });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(402);
    expect(json.error).toMatch(/expired/i);
  });

  it("rejects a request when consumeCredits reports insufficient credits, without calling the ensemble", async () => {
    mocks.consumeCredits.mockResolvedValue({ success: false });
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(402);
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

  it("returns a real answer and consumes a credit on a successful ensemble response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          answer: "The answer.",
          candidates: [{ provider_name: "openai", model: "gpt-4o-mini" }],
          sources: [],
          metrics: { top_score: 0.9, latency_ms: 1200 },
          providers_used: ["openai"],
        }),
      }),
    );

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.answer).toBe("The answer.");
    expect(json._source).toBe("python-ensemble");
    expect(mocks.consumeCredits).toHaveBeenCalledWith("user-1", 1, expect.objectContaining({ id: "user-1" }));
  });

  it("still consumes a credit even when the ensemble call then fails (credit is spent up front, atomically, before the call)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")));

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(503);
    expect(mocks.consumeCredits).toHaveBeenCalledWith("user-1", 1, expect.objectContaining({ id: "user-1" }));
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
      // Regression guard: the streaming path must cost its query the same
      // way the non-streaming path does, or the global daily spend cap
      // silently never sees any spend from stream:true traffic (the main
      // homepage UI always sends stream:true).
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

    it("bypasses the daily spend cap entirely for a local-only request", async () => {
      vi.stubEnv("DAILY_PROVIDER_SPEND_CAP_USD", "1");
      mocks.getTodayProviderSpendUsd.mockResolvedValue(999); // would otherwise block
      const fetchSpy = vi.fn().mockResolvedValue(
        jsonResponse({ answer: "Local answer.", candidates: [], sources: [], metrics: {} })
      );
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "hello", local_only: true }));

      expect(res.status).toBe(200);
      expect(mocks.getTodayProviderSpendUsd).not.toHaveBeenCalled();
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

      const res = await POST(postRequest({ prompt: "hello" }));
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

    it("bills/saves a team member's query against the team owner's tenant, tagging actor_id with the real caller", async () => {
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
      expect(mocks.consumeCredits).toHaveBeenCalledWith("owner-1", 1, expect.anything());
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

  describe("provider source, pool caps and response cache", () => {
    const OK = { answer: "Merged answer.", candidates: [], sources: [], metrics: {}, provider_failures: [] };
    const okFetch = (body: Record<string, unknown> = OK) =>
      vi.fn().mockResolvedValue({ ok: true, json: async () => body, headers: new Headers() });
    const sent = (spy: ReturnType<typeof vi.fn>, call = 0) => JSON.parse(spy.mock.calls[call][1].body);
    const KEY_ROW = { id: "k1", provider: "groq", encrypted_key: "enc" };

    beforeEach(() => {
      mocks.decryptApiKey.mockResolvedValue("customer-groq-key");
    });
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("sends a free account's query to the pool and says so", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "pool question" }));
      const json = await res.json();

      expect(sent(fetchSpy).key_policy).toBe("pool_fallback");
      expect(sent(fetchSpy).provider_keys).toBeUndefined();
      expect(json.provider_source).toBe("pool");
      expect(res.headers.get("x-multillm-cache")).toBe("miss");
    });

    it("refuses a paid account that has no keys of its own, before charging a credit or calling a provider", async () => {
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro" });
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "paid question" }));

      expect(res.status).toBe(400);
      expect((await res.json()).code).toBe("PROVIDER_KEY_REQUIRED");
      expect(mocks.consumeCredits).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("runs a paid account on its own keys only", async () => {
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro" });
      mocks.getApiKeys.mockResolvedValue([KEY_ROW]);
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "paid question" }));

      expect(res.status).toBe(200);
      expect(sent(fetchSpy).key_policy).toBe("byok_only");
      expect(sent(fetchSpy).provider_keys).toEqual({ groq: ["customer-groq-key"] });
      expect((await res.json()).provider_source).toBe("own_keys");
    });

    it("keeps a pilot (paid plan with an expiry) on the pool", async () => {
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro", plan_expires_at: "2099-01-01T00:00:00Z" });
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "pilot question" }));

      expect(res.status).toBe(200);
      expect(sent(fetchSpy).key_policy).toBe("pool_fallback");
    });

    it("lets a rollout switch put paid accounts on the pool", async () => {
      vi.stubEnv("POOL_FOR_PAID", "1");
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro" });
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      expect((await POST(postRequest({ prompt: "q" }))).status).toBe(200);
      expect(sent(fetchSpy).key_policy).toBe("pool_fallback");
    });

    it("serves an identical repeat from the cache: no provider call, no second credit", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const first = await POST(postRequest({ prompt: "Cache me" }));
      const second = await POST(postRequest({ prompt: "  Cache   me " }));
      const json = await second.json();

      expect(first.headers.get("x-multillm-cache")).toBe("miss");
      expect(second.headers.get("x-multillm-cache")).toBe("hit");
      expect(json.answer).toBe("Merged answer.");
      expect(json.cache.status).toBe("hit");
      expect(typeof json.cache.age_seconds).toBe("number");
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(mocks.consumeCredits).toHaveBeenCalledTimes(1);
    });

    it("never shares a cached answer between accounts", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "Same words" }));
      mocks.getAuthenticatedUserId.mockResolvedValue("user-2");
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, id: "user-2" });
      const other = await POST(postRequest({ prompt: "Same words" }));

      expect(other.headers.get("x-multillm-cache")).toBe("miss");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("honours cache:false and bypasses the cache", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "fresh please" }));
      const second = await POST(postRequest({ prompt: "fresh please", cache: false }));

      expect(second.headers.get("x-multillm-cache")).toBe("bypass");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("does not cache when the account's own keys are involved", async () => {
      mocks.getApiKeys.mockResolvedValue([KEY_ROW]);
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const first = await POST(postRequest({ prompt: "private" }));
      const second = await POST(postRequest({ prompt: "private" }));

      expect(first.headers.get("x-multillm-cache")).toBe("bypass");
      expect(second.headers.get("x-multillm-cache")).toBe("bypass");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("does not cache a partial answer", async () => {
      const partial = { ...OK, provider_failures: [{ provider_name: "X", bot_name: "Y", reason: "timeout" }] };
      const fetchSpy = okFetch(partial);
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "flaky" }));
      const second = await POST(postRequest({ prompt: "flaky" }));

      expect(second.headers.get("x-multillm-cache")).toBe("miss");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("stops a free account at its daily pool cap without charging or calling a provider", async () => {
      vi.stubEnv("POOL_DAILY_QUERIES_PER_ACCOUNT", "1");
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      expect((await POST(postRequest({ prompt: "one" }))).status).toBe(200);
      const blocked = await POST(postRequest({ prompt: "two" }));
      const json = await blocked.json();

      expect(blocked.status).toBe(429);
      expect(json.code).toBe("pool_account_daily_cap");
      expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(mocks.consumeCredits).toHaveBeenCalledTimes(1);
    });

    it("answers 503 when the shared pool is used up for the day", async () => {
      vi.stubEnv("POOL_DAILY_QUERIES_GLOBAL", "0");
      vi.stubGlobal("fetch", okFetch());

      const res = await POST(postRequest({ prompt: "anything" }));

      expect(res.status).toBe(503);
      expect((await res.json()).code).toBe("pool_global_daily_cap");
    });

    it("lets an account with its own keys carry on from them once the pool cap is reached", async () => {
      vi.stubEnv("POOL_DAILY_QUERIES_PER_ACCOUNT", "1");
      mocks.getApiKeys.mockResolvedValue([KEY_ROW]);
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "one" }));
      const second = await POST(postRequest({ prompt: "two" }));

      expect(second.status).toBe(200);
      expect(sent(fetchSpy, 1).key_policy).toBe("byok_only");
      expect((await second.json()).provider_source).toBe("own_keys");
    });

    it("does not touch the pool or cache for local-only requests", async () => {
      vi.stubEnv("POOL_DAILY_QUERIES_GLOBAL", "0");
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const res = await POST(postRequest({ prompt: "local", local_only: true }));

      expect(res.status).toBe(200);
      expect(res.headers.get("x-multillm-cache")).toBe("bypass");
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

    it("does not put the answer in the response cache, so a repeat is a fresh call", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      const first = await POST(postRequest({ prompt: "same words", no_log: true }));
      const second = await POST(postRequest({ prompt: "same words", no_log: true }));

      expect(first.headers.get("x-multillm-cache")).toBe("bypass");
      expect(second.headers.get("x-multillm-cache")).toBe("bypass");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("does not leave an earlier logged answer to be served to a no-log request", async () => {
      const fetchSpy = okFetch();
      vi.stubGlobal("fetch", fetchSpy);

      await POST(postRequest({ prompt: "cached before" }));
      const res = await POST(postRequest({ prompt: "cached before", no_log: true }));

      expect(res.headers.get("x-multillm-cache")).toBe("bypass");
      expect(fetchSpy).toHaveBeenCalledTimes(2);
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

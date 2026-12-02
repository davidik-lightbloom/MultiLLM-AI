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
  isDemoMode: vi.fn(),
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
vi.mock("@/lib/demoMode", () => ({
  isDemoMode: mocks.isDemoMode,
}));
vi.mock("@/lib/supabase/team", () => ({
  getTeamContext: mocks.getTeamContext,
}));

import { POST } from "./route";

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
    mocks.authenticateApiKey.mockResolvedValue(null);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE });
    // BYOK is mandatory outside local_only mode -- every test below is a
    // logged-in user who has already connected a provider key, unless it
    // explicitly overrides this to exercise the "no keys yet" 402 path.
    mocks.getApiKeys.mockResolvedValue([{ id: "key-1", provider: "openai", encrypted_key: "enc-openai-key" }]);
    mocks.decryptApiKey.mockImplementation(async (enc: string) => enc.replace(/^enc-/, "plain-"));
    mocks.getClientProject.mockResolvedValue(null);
    mocks.getClientIp.mockReturnValue("127.0.0.1");
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.isDemoMode.mockReturnValue(false);
    mocks.insertQuery.mockResolvedValue({ data: null, error: null });
    mocks.getTeamContext.mockImplementation(async (userId: string) => ({ tenantId: userId, role: "owner" }));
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

  it("rejects a request from a user with no provider keys connected, without calling the ensemble (BYOK is mandatory)", async () => {
    mocks.getApiKeys.mockResolvedValue([]);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello" }));
    const json = await res.json();

    expect(res.status).toBe(402);
    expect(json.code).toBe("NO_PROVIDER_KEYS");
    expect(json.error).toMatch(/provider api key/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("still allows local_only queries for a user with no provider keys connected", async () => {
    mocks.getApiKeys.mockResolvedValue([]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ answer: "Local answer.", candidates: [], sources: [], metrics: {} }),
      })
    );

    const res = await POST(postRequest({ prompt: "hello", local_only: true }));

    expect(res.status).toBe(200);
  });

  it("returns 429 with a Retry-After header when rate limited", async () => {
    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 42 });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
  });

  it("rate-limits demo-mode requests as pro-tier scoped per-IP, but still requires a provider key -- BYOK is mandatory even in demo mode", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    mocks.getClientIp.mockReturnValue("198.51.100.7");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello", deep_review: true }));
    const json = await res.json();

    expect(mocks.checkRateLimit).toHaveBeenCalledWith(
      expect.objectContaining({ tier: "pro", identityKey: "demo:198.51.100.7" })
    );
    // No real session -- there's nowhere a BYO key could have come from, so
    // an anonymous/demo caller can't run a remote-provider query at all.
    expect(res.status).toBe(402);
    expect(json.code).toBe("NO_PROVIDER_KEYS");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("still allows a demo-mode local_only request, with Deep Review eligibility forwarded for its pro-tier treatment", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ answer: "Local answer.", candidates: [], sources: [], metrics: {} }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello", local_only: true, deep_review: true }));

    expect(res.status).toBe(200);
    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sentBody.local_only).toBe(true);
    expect(sentBody.deep_review).toBe(true);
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

  it("returns a real answer on a successful ensemble response, forwarding the user's own decrypted provider key", async () => {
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
    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    // The row's encrypted_key was "enc-openai-key" -- decryptApiKey's mock
    // strips the "enc-" prefix, so the plaintext forwarded here is never the
    // stored ciphertext itself.
    expect(sentBody.provider_keys).toEqual({ openai: ["plain-openai-key"] });
    expect(mocks.incrementApiKeyUsage).toHaveBeenCalledWith("key-1");
  });

  it("never forwards provider_keys for a local_only request, and never decrypts the user's keys for it", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ answer: "Local answer.", candidates: [], sources: [], metrics: {} }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    const res = await POST(postRequest({ prompt: "hello", local_only: true }));

    expect(res.status).toBe(200);
    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sentBody.provider_keys).toBeUndefined();
    expect(mocks.getApiKeys).not.toHaveBeenCalled();
  });

  it("still records provider-key usage even when the ensemble call then fails (fire-and-forget, not conditioned on success)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")));

    const res = await POST(postRequest({ prompt: "hello" }));

    expect(res.status).toBe(503);
    expect(mocks.incrementApiKeyUsage).toHaveBeenCalledWith("key-1");
  });

  describe("stream: true (Feature 2)", () => {
    function sseResponse(events: Record<string, unknown>[]) {
      const body = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
      return {
        ok: true,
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

      // Pro plan: same mode='deep' request now also gets Deep Review.
      mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro" });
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
      // BYO provider keys are loaded against the team owner's tenant too,
      // same as credits/billing used to be -- a member's query runs on the
      // keys the owner connected, not anything of their own.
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
});

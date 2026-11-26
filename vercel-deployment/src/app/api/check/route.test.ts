import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { BackendNotConfiguredError } from "@/lib/backendConfig";
import { __clearKvMemory } from "@/lib/kv";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  authenticateApiKey: vi.fn(),
  getProfile: vi.fn(),
  consumeCredits: vi.fn(),
  getApiKeys: vi.fn(),
  incrementApiKeyUsage: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  decryptApiKey: vi.fn(),
  getTodayProviderSpendUsd: vi.fn(),
  recordQueryError: vi.fn(),
  getTeamContext: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({ getAuthenticatedUserId: mocks.getAuthenticatedUserId }));
vi.mock("@/lib/apiKeyAuth", () => ({ authenticateApiKey: mocks.authenticateApiKey }));
vi.mock("@/lib/supabase/services", () => ({
  getProfile: mocks.getProfile,
  consumeCredits: mocks.consumeCredits,
  getApiKeys: mocks.getApiKeys,
  incrementApiKeyUsage: mocks.incrementApiKeyUsage,
  getTodayProviderSpendUsd: mocks.getTodayProviderSpendUsd,
  recordQueryError: mocks.recordQueryError,
}));
vi.mock("@/lib/rateLimiter", () => ({ checkRateLimit: mocks.checkRateLimit, getClientIp: mocks.getClientIp }));
vi.mock("@/lib/encryption", () => ({ decryptApiKey: mocks.decryptApiKey }));
vi.mock("@/lib/supabase/team", () => ({ getTeamContext: mocks.getTeamContext }));

import { POST } from "./route";

const PROFILE = {
  id: "user-1",
  plan: "free" as const,
  credits: 100,
  credits_period_start: "2026-01-01T00:00:00Z",
  plan_expires_at: null as string | null,
  is_active: true,
};

const REPORT = {
  claims: [{ id: 1, claim: "Founded in 2012.", verdict: "supported", judgments: [] }],
  confidence: 1,
  calls: 3,
};

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new NextRequest("http://localhost:3000/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );

const okFetch = (body: unknown = REPORT) => vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });
const sent = (spy: ReturnType<typeof vi.fn>) => JSON.parse(spy.mock.calls[0][1].body);
const DRAFT = { draft: "The company was founded in 2012." };

describe("POST /api/check", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __clearKvMemory();
    vi.stubEnv("INTERNAL_API_SECRET", "internal");
    mocks.authenticateApiKey.mockResolvedValue(null);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getProfile.mockResolvedValue({ ...PROFILE });
    mocks.getApiKeys.mockResolvedValue([]);
    mocks.consumeCredits.mockResolvedValue({ success: true, remainingCredits: 99 });
    mocks.getClientIp.mockReturnValue("127.0.0.1");
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.getTeamContext.mockImplementation(async (id: string) => ({ tenantId: id, role: "owner" }));
    mocks.getTodayProviderSpendUsd.mockResolvedValue(0);
    mocks.recordQueryError.mockResolvedValue(undefined);
    mocks.decryptApiKey.mockResolvedValue("customer-key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("refuses an empty or oversized draft before charging or calling anything", async () => {
    const fetchSpy = okFetch();
    vi.stubGlobal("fetch", fetchSpy);

    for (const body of [{ draft: "" }, {}, { draft: "x".repeat(8001) }]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      expect((await res.json()).code).toBe("INVALID_REQUEST");
    }
    expect(mocks.consumeCredits).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("forwards the draft and sources to the engine with the internal secret, on the pool for a free account", async () => {
    const fetchSpy = okFetch();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await post(
      { ...DRAFT, sources: [{ label: "Report", text: "Founded in 2012." }, { text: "   " }], verifiers: 99, privacy_redaction: false },
      { "x-request-id": "trace-1" },
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(fetchSpy.mock.calls[0][0]).toMatch(/\/api\/check$/);
    expect(fetchSpy.mock.calls[0][1].headers["x-internal-secret"]).toBe("internal");
    expect(sent(fetchSpy)).toMatchObject({
      draft: DRAFT.draft,
      sources: [{ label: "Report", text: "Founded in 2012." }], // the blank box is dropped
      verifiers: 3, // clamped
      privacy_redaction: false,
      key_policy: "pool_fallback",
    });
    expect(sent(fetchSpy).provider_keys).toBeUndefined();
    expect(json.provider_source).toBe("pool");
    expect(json.request_id).toBe("trace-1");
    expect(json.claims).toHaveLength(1);
  });

  it("charges one credit for a signed-in account, and none for an anonymous caller", async () => {
    vi.stubGlobal("fetch", okFetch());
    await post(DRAFT);
    expect(mocks.consumeCredits).toHaveBeenCalledTimes(1);

    mocks.consumeCredits.mockClear();
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    mocks.getProfile.mockResolvedValue(null);
    expect((await post(DRAFT)).status).toBe(200);
    expect(mocks.consumeCredits).not.toHaveBeenCalled();
  });

  it("refuses a paid account with no keys of its own, uncharged", async () => {
    mocks.getProfile.mockResolvedValue({ ...PROFILE, plan: "pro" });
    const fetchSpy = okFetch();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await post(DRAFT);

    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe("PROVIDER_KEY_REQUIRED");
    expect(mocks.consumeCredits).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("runs a paid account on its own keys only", async () => {
    mocks.getProfile.mockResolvedValue({ ...PROFILE, plan: "pro" });
    mocks.getApiKeys.mockResolvedValue([{ id: "k1", provider: "groq", encrypted_key: "enc" }]);
    const fetchSpy = okFetch();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await post(DRAFT);

    expect(sent(fetchSpy).key_policy).toBe("byok_only");
    expect(sent(fetchSpy).provider_keys).toEqual({ groq: ["customer-key"] });
    expect((await res.json()).provider_source).toBe("own_keys");
  });

  it("stops at the daily pool cap before charging or calling a provider", async () => {
    vi.stubEnv("POOL_DAILY_QUERIES_PER_ACCOUNT", "1");
    const fetchSpy = okFetch();
    vi.stubGlobal("fetch", fetchSpy);

    expect((await post(DRAFT)).status).toBe(200);
    const blocked = await post(DRAFT);

    expect(blocked.status).toBe(429);
    expect((await blocked.json()).code).toBe("pool_account_daily_cap");
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(mocks.consumeCredits).toHaveBeenCalledTimes(1);
  });

  it("honours the plan and credit gates", async () => {
    vi.stubGlobal("fetch", okFetch());

    mocks.getProfile.mockResolvedValue({ ...PROFILE, is_active: false });
    expect((await post(DRAFT)).status).toBe(403);

    mocks.getProfile.mockResolvedValue({ ...PROFILE, plan_expires_at: "2020-01-01T00:00:00Z" });
    expect((await post(DRAFT)).status).toBe(402);

    mocks.getProfile.mockResolvedValue({ ...PROFILE });
    mocks.consumeCredits.mockResolvedValue({ success: false });
    const out = await post(DRAFT);
    expect(out.status).toBe(402);
    expect((await out.json()).code).toBe("OUT_OF_CREDITS");

    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 9 });
    const limited = await post(DRAFT);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("9");
  });

  it("passes the engine's 400 through as a request error, and reports a failing engine as 503", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ detail: "No checkable claims were found in the draft." }) }));
    const bad = await post(DRAFT);
    expect(bad.status).toBe(400);
    expect(await bad.json()).toMatchObject({ error: "No checkable claims were found in the draft.", code: "INVALID_REQUEST" });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) }));
    const down = await post(DRAFT);
    expect(down.status).toBe(503);
    expect((await down.json()).code).toBe("ENSEMBLE_UNAVAILABLE");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await post(DRAFT)).status).toBe(503);
  });

  it("answers 503 BACKEND_NOT_CONFIGURED in JSON when there is no database", async () => {
    mocks.authenticateApiKey.mockRejectedValue(new BackendNotConfiguredError(["SUPABASE_SERVICE_ROLE_KEY"]));
    const res = await post(DRAFT);
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("BACKEND_NOT_CONFIGURED");
  });
});

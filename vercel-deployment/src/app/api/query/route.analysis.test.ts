// The merge step's agreed/disputed analysis must survive the hop through this
// route on both response paths. Kept in its own file so it doesn't collide with
// edits to the (large, busy) route.test.ts; the mocks below mirror its setup.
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

vi.mock("@/lib/supabase/serverAuth", () => ({ getAuthenticatedUserId: mocks.getAuthenticatedUserId }));
vi.mock("@/lib/apiKeyAuth", () => ({ authenticateApiKey: mocks.authenticateApiKey }));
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
  createServerSupabaseClient: () => ({ from: () => ({ insert: mocks.insertQuery }) }),
}));
vi.mock("@/lib/rateLimiter", () => ({ checkRateLimit: mocks.checkRateLimit, getClientIp: mocks.getClientIp }));
vi.mock("@/lib/encryption", () => ({ decryptApiKey: mocks.decryptApiKey }));
vi.mock("@/lib/supabase/team", () => ({ getTeamContext: mocks.getTeamContext }));

import { POST } from "./route";
import { __clearKvMemory } from "@/lib/kv";

const PROFILE = {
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

const ANALYSIS = {
  agreed: ["Generally safe"],
  disputed: [{ point: "Dosage", positions: [{ bot: "Factual Analyst", stance: "low" }] }],
  agreement: 0.5,
};

const request = (body: unknown) =>
  new NextRequest("http://localhost:3000/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const jsonUpstream = (extra: Record<string, unknown>) =>
  new Response(
    JSON.stringify({ answer: "Merged.", candidates: [], sources: [], metrics: {}, provider_failures: [], ...extra }),
    { status: 200, headers: { "content-type": "application/json" } },
  );

describe("POST /api/query: agreement analysis passthrough", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __clearKvMemory();
    mocks.authenticateApiKey.mockResolvedValue(null);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getProfile.mockResolvedValue({ ...PROFILE });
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

  it("returns the analysis from the JSON response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonUpstream({ analysis: ANALYSIS })));
    const res = await POST(request({ prompt: "hello" }));
    expect(res.status).toBe(200);
    expect((await res.json()).analysis).toEqual(ANALYSIS);
  });

  it("returns analysis: null, not undefined, when the ensemble sent none", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonUpstream({})));
    const body = await (await POST(request({ prompt: "hello" }))).json();
    expect(body).toHaveProperty("analysis", null);
  });

  it("forwards the analysis in the stream's done event, byte for byte", async () => {
    const done = { event: "done", answer: "Streamed.", candidates: [], sources: [], metrics: {}, analysis: ANALYSIS };
    const sse = `data: ${JSON.stringify({ event: "status", stage: "synthesizing" })}\n\ndata: ${JSON.stringify(done)}\n\n`;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(sse));
            controller.close();
          },
        }),
      }),
    );

    const res = await POST(request({ prompt: "hello", stream: true }));
    const text = await res.text();
    const doneLine = text.split("\n\n").find((chunk) => chunk.includes('"event":"done"'))!;
    expect(JSON.parse(doneLine.replace(/^data:\s*/, "")).analysis).toEqual(ANALYSIS);
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  resolveCallerTenant: vi.fn(),
  getQueryById: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  isDemoMode: vi.fn(),
}));

vi.mock("@/lib/callerAuth", () => ({ resolveCallerTenant: mocks.resolveCallerTenant }));
vi.mock("@/lib/supabase/services", () => ({ getQueryById: mocks.getQueryById }));
vi.mock("@/lib/rateLimiter", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getClientIp: mocks.getClientIp,
}));
vi.mock("@/lib/demoMode", () => ({ isDemoMode: mocks.isDemoMode }));

import { GET } from "./route";

const ID = "ecc2e42d-c781-4da5-9e54-343da4527a2b";
const get = (id: string) =>
  GET(new NextRequest("http://localhost:3000/api/queries/x"), { params: Promise.resolve({ id }) });

const ROW = {
  id: ID,
  user_id: "tenant-1",
  actor_id: "member-9",
  project_id: null,
  prompt: "Compare REST and gRPC",
  answer: "REST is resource oriented.",
  top_provider: "Google Gemini",
  top_model: "gemini",
  confidence_score: 0.81,
  latency_ms: 1500,
  carbon_saved: 0.2,
  emissions: 0.01,
  estimated_cost_usd: 0.0004,
  candidates: [{ provider_name: "Google Gemini", total_score: 0.81 }],
  sources: [{ source_id: "S1" }],
  created_at: "2026-11-21T10:00:00Z",
};

describe("GET /api/queries/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDemoMode.mockReturnValue(false);
    mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: null });
    mocks.getQueryById.mockResolvedValue({ ...ROW });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.getClientIp.mockReturnValue("127.0.0.1");
  });

  it("returns 401 when not authenticated, without touching the database", async () => {
    mocks.resolveCallerTenant.mockResolvedValue(null);
    expect((await get(ID)).status).toBe(401);
    expect(mocks.getQueryById).not.toHaveBeenCalled();
  });

  it("returns 404 for a malformed id without querying the database", async () => {
    for (const bad of ["abc", "1; drop table queries", "x' or '1'='1", "not-a-uuid"]) {
      expect((await get(bad)).status).toBe(404);
    }
    expect(mocks.getQueryById).not.toHaveBeenCalled();
  });

  it("looks the query up scoped to the caller's tenant", async () => {
    await get(ID);
    expect(mocks.getQueryById).toHaveBeenCalledWith("tenant-1", ID);
  });

  it("returns 404 when the query belongs to someone else (indistinguishable from missing)", async () => {
    // getQueryById filters by tenant, so another tenant's id comes back null.
    mocks.getQueryById.mockResolvedValue(null);
    const res = await get(ID);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });

  it("returns the full query: prompt, answer, candidates, sources and metrics", async () => {
    const res = await get(ID);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.id).toBe(ID);
    expect(json.prompt).toBe("Compare REST and gRPC");
    expect(json.answer).toBe("REST is resource oriented.");
    expect(json.candidates).toEqual(ROW.candidates);
    expect(json.sources).toEqual(ROW.sources);
    expect(json.metrics).toEqual({
      accuracy: 0.81,
      latency_s: 1.5,
      carbon_saved_g: 0.2,
      emissions_g: 0.01,
      estimated_cost_usd: 0.0004,
    });
  });

  it("does not leak the owner's or the asking member's user ids", async () => {
    const json = await (await get(ID)).json();
    expect(JSON.stringify(json)).not.toContain("tenant-1");
    expect(JSON.stringify(json)).not.toContain("member-9");
    expect(json).not.toHaveProperty("user_id");
    expect(json).not.toHaveProperty("actor_id");
  });

  it("omits share_token entirely while sharing is switched off", async () => {
    mocks.getQueryById.mockResolvedValue({ ...ROW, share_token: "SECRETTOKEN" });
    const json = await (await get(ID)).json();
    expect(json).not.toHaveProperty("share_token");
    expect(JSON.stringify(json)).not.toContain("SECRETTOKEN");
  });

  it("reports the share token (or null) to the owner once sharing is switched on", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHARE_LINKS", "1");
    try {
      mocks.getQueryById.mockResolvedValue({ ...ROW, share_token: "abcDEF123-_abcDEF123-_" });
      expect((await (await get(ID)).json()).share_token).toBe("abcDEF123-_abcDEF123-_");
      mocks.getQueryById.mockResolvedValue({ ...ROW }); // column absent or not shared
      expect((await (await get(ID)).json()).share_token).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("returns empty arrays when candidates or sources were never stored", async () => {
    mocks.getQueryById.mockResolvedValue({ ...ROW, candidates: null, sources: null });
    const json = await (await get(ID)).json();
    expect(json.candidates).toEqual([]);
    expect(json.sources).toEqual([]);
  });

  it("returns 404 in demo mode", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    expect((await get(ID)).status).toBe(404);
  });

  it("returns 429 with Retry-After when an API key is over its limit", async () => {
    mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: { keyId: "k1", tier: "free" } });
    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 12 });
    const res = await get(ID);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("12");
    expect(mocks.getQueryById).not.toHaveBeenCalled();
  });
});

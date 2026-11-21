import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  resolveCallerTenant: vi.fn(),
  listQueries: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  isDemoMode: vi.fn(),
}));

vi.mock("@/lib/callerAuth", () => ({ resolveCallerTenant: mocks.resolveCallerTenant }));
vi.mock("@/lib/supabase/services", () => ({ listQueries: mocks.listQueries }));
vi.mock("@/lib/rateLimiter", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getClientIp: mocks.getClientIp,
}));
vi.mock("@/lib/demoMode", () => ({ isDemoMode: mocks.isDemoMode }));

import { GET } from "./route";

const get = (qs = "") => GET(new NextRequest(`http://localhost:3000/api/queries${qs}`));

describe("GET /api/queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDemoMode.mockReturnValue(false);
    mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: null });
    mocks.listQueries.mockResolvedValue({ items: [], hasMore: false });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.getClientIp.mockReturnValue("127.0.0.1");
  });

  it("returns 401 when the caller is not authenticated, without touching the database", async () => {
    mocks.resolveCallerTenant.mockResolvedValue(null);
    const res = await get();
    expect(res.status).toBe(401);
    expect(mocks.listQueries).not.toHaveBeenCalled();
  });

  it("returns an empty list in demo mode", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    const res = await get();
    expect(await res.json()).toEqual({ queries: [], has_more: false });
    expect(mocks.listQueries).not.toHaveBeenCalled();
  });

  it("lists the caller's tenant with default paging", async () => {
    mocks.listQueries.mockResolvedValue({ items: [{ id: "q1", prompt: "hi" }], hasMore: true });
    const res = await get();
    expect(await res.json()).toEqual({ queries: [{ id: "q1", prompt: "hi" }], has_more: true });
    expect(mocks.listQueries).toHaveBeenCalledWith("tenant-1", { limit: 20, offset: 0, search: null });
  });

  it("parses, clamps and trims limit, offset and search", async () => {
    await get("?limit=9999&offset=40&q=%20rest%20");
    expect(mocks.listQueries).toHaveBeenCalledWith("tenant-1", { limit: 50, offset: 40, search: "rest" });
  });

  it("falls back to safe defaults for junk paging values", async () => {
    await get("?limit=abc&offset=-3&q=%20%20");
    expect(mocks.listQueries).toHaveBeenCalledWith("tenant-1", { limit: 20, offset: 0, search: null });
  });

  it("ignores a client-supplied user id: only the authenticated tenant is ever queried", async () => {
    await get("?user_id=someone-else&tenant_id=someone-else");
    expect(mocks.listQueries).toHaveBeenCalledTimes(1);
    expect(mocks.listQueries.mock.calls[0][0]).toBe("tenant-1");
  });

  it("does not rate limit a signed-in dashboard user browsing their history", async () => {
    await get();
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("rate limits an API-key caller per key at the key's tier", async () => {
    mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: { keyId: "k1", tier: "pro" } });
    await get();
    expect(mocks.checkRateLimit).toHaveBeenCalledWith({ ip: "127.0.0.1", identityKey: "key:k1", tier: "pro" });
  });

  it("returns 429 with Retry-After when an API key is over its limit", async () => {
    mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: { keyId: "k1", tier: "free" } });
    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 30 });
    const res = await get();
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("30");
    expect(mocks.listQueries).not.toHaveBeenCalled();
  });
});

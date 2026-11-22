import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  resolveCallerTenant: vi.fn(),
  createQueryShare: vi.fn(),
  revokeQueryShare: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  isDemoMode: vi.fn(),
}));

vi.mock("@/lib/callerAuth", () => ({ resolveCallerTenant: mocks.resolveCallerTenant }));
vi.mock("@/lib/supabase/services", () => ({
  createQueryShare: mocks.createQueryShare,
  revokeQueryShare: mocks.revokeQueryShare,
}));
vi.mock("@/lib/rateLimiter", () => ({ checkRateLimit: mocks.checkRateLimit, getClientIp: mocks.getClientIp }));
vi.mock("@/lib/demoMode", () => ({ isDemoMode: mocks.isDemoMode }));

import { POST, DELETE } from "./route";

const ID = "ecc2e42d-c781-4da5-9e54-343da4527a2b";
const req = (method: string) => new NextRequest("http://localhost:3000/api/queries/x/share", { method });
const call = (fn: typeof POST, id = ID) => fn(req("POST"), { params: Promise.resolve({ id }) });

describe("share endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SHARE_LINKS", "1");
    mocks.isDemoMode.mockReturnValue(false);
    mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: null });
    mocks.createQueryShare.mockResolvedValue({ ok: true, token: "abcDEF123-_abcDEF123-_" });
    mocks.revokeQueryShare.mockResolvedValue({ ok: true, token: null });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.getClientIp.mockReturnValue("127.0.0.1");
  });
  afterEach(() => vi.unstubAllEnvs());

  describe.each([
    ["POST", POST, () => mocks.createQueryShare],
    ["DELETE", DELETE, () => mocks.revokeQueryShare],
  ] as const)("%s guards", (_name, handler, service) => {
    it("is a 404 when the feature flag is off, touching nothing", async () => {
      vi.stubEnv("NEXT_PUBLIC_SHARE_LINKS", "");
      expect((await call(handler)).status).toBe(404);
      expect(mocks.resolveCallerTenant).not.toHaveBeenCalled();
      expect(service()).not.toHaveBeenCalled();
    });

    it("is a 404 in demo mode, before the (mock) database is reached", async () => {
      mocks.isDemoMode.mockReturnValue(true);
      expect((await call(handler)).status).toBe(404);
      expect(service()).not.toHaveBeenCalled();
    });

    it("is a 401 when not authenticated", async () => {
      mocks.resolveCallerTenant.mockResolvedValue(null);
      expect((await call(handler)).status).toBe(401);
      expect(service()).not.toHaveBeenCalled();
    });

    it("is a 404 for a malformed id, without a database call", async () => {
      for (const bad of ["abc", "1; drop table queries", "x' or '1'='1"]) {
        expect((await call(handler, bad)).status).toBe(404);
      }
      expect(service()).not.toHaveBeenCalled();
    });

    it("is a 404 when the query is not the caller's tenant's", async () => {
      service().mockResolvedValue({ ok: false, reason: "not_found" });
      expect((await call(handler)).status).toBe(404);
    });

    it("is a 503 SHARING_UNAVAILABLE when the migration has not been applied", async () => {
      service().mockResolvedValue({ ok: false, reason: "unavailable" });
      const res = await call(handler);
      expect(res.status).toBe(503);
      expect((await res.json()).code).toBe("SHARING_UNAVAILABLE");
    });

    it("is a 500 for any other failure, without leaking details", async () => {
      service().mockResolvedValue({ ok: false, reason: "error" });
      const res = await call(handler);
      expect(res.status).toBe(500);
      expect(JSON.stringify(await res.json())).not.toMatch(/postgres|pgrst|sql/i);
    });

    it("rate limits an API-key caller per key", async () => {
      mocks.resolveCallerTenant.mockResolvedValue({ tenantId: "tenant-1", apiKey: { keyId: "k1", tier: "free" } });
      mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 9 });
      const res = await call(handler);
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe("9");
      expect(service()).not.toHaveBeenCalled();
    });
  });

  describe("POST", () => {
    it("shares the caller's tenant's query and returns the token and public path", async () => {
      const res = await call(POST);
      const json = await res.json();
      expect(res.status).toBe(200);
      expect(json.token).toBe("abcDEF123-_abcDEF123-_");
      expect(json.path).toBe("/share/abcDEF123-_abcDEF123-_");
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      // Scoped to the authenticated tenant, with a freshly generated candidate token.
      const [tenant, id, candidate] = mocks.createQueryShare.mock.calls[0];
      expect(tenant).toBe("tenant-1");
      expect(id).toBe(ID);
      expect(candidate).toMatch(/^[A-Za-z0-9_-]{22}$/);
    });

    it("never takes the tenant from the request", async () => {
      await POST(
        new NextRequest("http://localhost:3000/api/queries/x/share?user_id=evil&tenant_id=evil", { method: "POST" }),
        { params: Promise.resolve({ id: ID }) }
      );
      expect(mocks.createQueryShare.mock.calls[0][0]).toBe("tenant-1");
    });
  });

  describe("DELETE", () => {
    it("revokes sharing for the caller's tenant's query", async () => {
      const res = await call(DELETE);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ shared: false });
      expect(mocks.revokeQueryShare).toHaveBeenCalledWith("tenant-1", ID);
    });
  });
});

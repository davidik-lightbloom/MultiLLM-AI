import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  getApiKeyById: vi.fn(),
  deleteApiKey: vi.fn(),
  isDemoMode: vi.fn(),
  getTeamContext: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({
  getAuthenticatedUserId: mocks.getAuthenticatedUserId,
}));
vi.mock("@/lib/supabase/services", () => ({
  getApiKeyById: mocks.getApiKeyById,
  deleteApiKey: mocks.deleteApiKey,
}));
vi.mock("@/lib/demoMode", () => ({
  isDemoMode: mocks.isDemoMode,
}));
vi.mock("@/lib/supabase/team", () => ({
  getTeamContext: mocks.getTeamContext,
  isTeamManager: (role: string) => role === "owner" || role === "admin",
}));

import { DELETE } from "./route";

function deleteRequest() {
  return new NextRequest("http://localhost:3000/api/provider-keys/key-1", { method: "DELETE" });
}

function params(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("DELETE /api/provider-keys/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDemoMode.mockReturnValue(false);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getTeamContext.mockResolvedValue({ tenantId: "user-1", role: "owner" });
    mocks.getApiKeyById.mockResolvedValue({ id: "key-1", user_id: "user-1", provider: "openai" });
    mocks.deleteApiKey.mockResolvedValue(true);
  });

  it("requires authentication", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    const res = await DELETE(deleteRequest(), params("key-1"));
    expect(res.status).toBe(401);
  });

  it("refuses a plain team member (not owner/admin)", async () => {
    mocks.getTeamContext.mockResolvedValue({ tenantId: "owner-1", role: "member" });
    const res = await DELETE(deleteRequest(), params("key-1"));
    expect(res.status).toBe(403);
    expect(mocks.deleteApiKey).not.toHaveBeenCalled();
  });

  it("returns 404 for a key that doesn't exist", async () => {
    mocks.getApiKeyById.mockResolvedValue(null);
    const res = await DELETE(deleteRequest(), params("missing"));
    expect(res.status).toBe(404);
  });

  it("returns 404 (not 403) for a key owned by a different tenant -- never confirms another tenant's key exists", async () => {
    mocks.getApiKeyById.mockResolvedValue({ id: "key-1", user_id: "someone-else", provider: "openai" });
    const res = await DELETE(deleteRequest(), params("key-1"));
    expect(res.status).toBe(404);
    expect(mocks.deleteApiKey).not.toHaveBeenCalled();
  });

  it("deletes a key that belongs to the caller's own tenant", async () => {
    const res = await DELETE(deleteRequest(), params("key-1"));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mocks.deleteApiKey).toHaveBeenCalledWith("key-1");
  });

  it("refuses to delete a key in demo mode", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    const res = await DELETE(deleteRequest(), params("key-1"));
    expect(res.status).toBe(403);
    expect(mocks.getAuthenticatedUserId).not.toHaveBeenCalled();
  });
});

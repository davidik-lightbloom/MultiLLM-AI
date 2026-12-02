import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  getApiKeys: vi.fn(),
  getApiKey: vi.fn(),
  createApiKey: vi.fn(),
  updateApiKey: vi.fn(),
  encryptApiKey: vi.fn(),
  isDemoMode: vi.fn(),
  getTeamContext: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({
  getAuthenticatedUserId: mocks.getAuthenticatedUserId,
}));
vi.mock("@/lib/supabase/services", () => ({
  getApiKeys: mocks.getApiKeys,
  getApiKey: mocks.getApiKey,
  createApiKey: mocks.createApiKey,
  updateApiKey: mocks.updateApiKey,
}));
vi.mock("@/lib/encryption", () => ({
  encryptApiKey: mocks.encryptApiKey,
}));
vi.mock("@/lib/demoMode", () => ({
  isDemoMode: mocks.isDemoMode,
}));
vi.mock("@/lib/supabase/team", () => ({
  getTeamContext: mocks.getTeamContext,
  isTeamManager: (role: string) => role === "owner" || role === "admin",
}));

import { GET, POST } from "./route";

function postRequest(body: unknown) {
  return new NextRequest("http://localhost:3000/api/provider-keys", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/provider-keys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDemoMode.mockReturnValue(false);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getTeamContext.mockResolvedValue({ tenantId: "user-1", role: "owner" });
  });

  it("requires authentication", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns an empty list in demo mode without touching the database", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    const res = await GET();
    const json = await res.json();
    expect(json.keys).toEqual([]);
    expect(mocks.getAuthenticatedUserId).not.toHaveBeenCalled();
  });

  it("never echoes the encrypted key back, only metadata", async () => {
    mocks.getApiKeys.mockResolvedValue([
      {
        id: "key-1",
        provider: "openai",
        name: "My OpenAI key",
        encrypted_key: "super-secret-ciphertext",
        usage_count: 3,
        last_used_at: "2026-01-02T00:00:00Z",
        created_at: "2026-01-01T00:00:00Z",
      },
    ]);

    const res = await GET();
    const json = await res.json();

    expect(json.keys).toEqual([
      {
        id: "key-1",
        provider: "openai",
        label: "OpenAI",
        name: "My OpenAI key",
        usage_count: 3,
        last_used_at: "2026-01-02T00:00:00Z",
        created_at: "2026-01-01T00:00:00Z",
      },
    ]);
    expect(JSON.stringify(json)).not.toContain("super-secret-ciphertext");
  });

  it("reads keys against the team owner's tenant for a team member", async () => {
    mocks.getTeamContext.mockResolvedValue({ tenantId: "owner-1", role: "member" });
    mocks.getApiKeys.mockResolvedValue([]);

    await GET();

    expect(mocks.getApiKeys).toHaveBeenCalledWith("owner-1");
  });
});

describe("POST /api/provider-keys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDemoMode.mockReturnValue(false);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getTeamContext.mockResolvedValue({ tenantId: "user-1", role: "owner" });
    mocks.getApiKey.mockResolvedValue(null);
    mocks.encryptApiKey.mockImplementation(async (key: string) => `encrypted(${key})`);
    mocks.createApiKey.mockResolvedValue({
      id: "key-1",
      provider: "openai",
      name: "OpenAI",
      created_at: "2026-01-01T00:00:00Z",
    });
  });

  it("requires authentication", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);
    const res = await POST(postRequest({ provider: "openai", key: "sk-test" }));
    expect(res.status).toBe(401);
  });

  it("refuses to connect a key in demo mode", async () => {
    mocks.isDemoMode.mockReturnValue(true);
    const res = await POST(postRequest({ provider: "openai", key: "sk-test" }));
    expect(res.status).toBe(403);
    expect(mocks.getAuthenticatedUserId).not.toHaveBeenCalled();
  });

  it("refuses a plain team member (not owner/admin)", async () => {
    mocks.getTeamContext.mockResolvedValue({ tenantId: "owner-1", role: "member" });
    const res = await POST(postRequest({ provider: "openai", key: "sk-test" }));
    expect(res.status).toBe(403);
    expect(mocks.createApiKey).not.toHaveBeenCalled();
  });

  it("rejects an unsupported provider", async () => {
    const res = await POST(postRequest({ provider: "anthropic", key: "sk-test" }));
    expect(res.status).toBe(400);
    expect(mocks.createApiKey).not.toHaveBeenCalled();
  });

  it("rejects a missing key", async () => {
    const res = await POST(postRequest({ provider: "openai", key: "" }));
    expect(res.status).toBe(400);
  });

  it("encrypts the key before storing it -- the plaintext never reaches createApiKey", async () => {
    const res = await POST(postRequest({ provider: "openai", key: "sk-plaintext" }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mocks.encryptApiKey).toHaveBeenCalledWith("sk-plaintext");
    expect(mocks.createApiKey).toHaveBeenCalledWith("user-1", "openai", "OpenAI", "encrypted(sk-plaintext)");
    expect(json.id).toBe("key-1");
    expect(JSON.stringify(json)).not.toContain("sk-plaintext");
  });

  it("defaults the name to the provider's label when none is given", async () => {
    await POST(postRequest({ provider: "groq", key: "gsk-test" }));
    expect(mocks.createApiKey).toHaveBeenCalledWith("user-1", "groq", "Groq", expect.any(String));
  });

  it("rotates (updates) an existing key for the same provider instead of erroring on the unique constraint", async () => {
    mocks.getApiKey.mockResolvedValue({ id: "key-1", provider: "openai", name: "Old name" });
    mocks.updateApiKey.mockResolvedValue({
      id: "key-1",
      provider: "openai",
      name: "OpenAI",
      created_at: "2026-01-01T00:00:00Z",
    });

    const res = await POST(postRequest({ provider: "openai", key: "sk-new" }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mocks.updateApiKey).toHaveBeenCalledWith(
      "key-1",
      expect.objectContaining({ encrypted_key: "encrypted(sk-new)", is_active: true })
    );
    expect(mocks.createApiKey).not.toHaveBeenCalled();
    expect(json.rotated).toBe(true);
  });

  it("stores a team member's key against the team owner's tenant", async () => {
    mocks.getTeamContext.mockResolvedValue({ tenantId: "owner-1", role: "admin" });

    await POST(postRequest({ provider: "openai", key: "sk-test" }));

    expect(mocks.getApiKey).toHaveBeenCalledWith("owner-1", "openai");
    expect(mocks.createApiKey).toHaveBeenCalledWith("owner-1", "openai", "OpenAI", expect.any(String));
  });
});

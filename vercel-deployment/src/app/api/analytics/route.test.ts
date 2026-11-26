import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  getQueries: vi.fn(),
  getQueryStats: vi.fn(),
  getTeamContext: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({
  getAuthenticatedUserId: mocks.getAuthenticatedUserId,
}));
vi.mock("@/lib/supabase/services", () => ({
  getQueries: mocks.getQueries,
  getQueryStats: mocks.getQueryStats,
}));
vi.mock("@/lib/supabase/team", () => ({
  getTeamContext: mocks.getTeamContext,
}));

import { GET } from "./route";

function getRequest() {
  return new NextRequest("http://localhost:3000/api/analytics");
}

describe("GET /api/analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getTeamContext.mockImplementation(async (userId: string) => ({ tenantId: userId, role: "owner" }));
  });

  it("reads a team member's analytics from their team owner's tenant id", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue("member-1");
    mocks.getTeamContext.mockResolvedValue({ tenantId: "owner-1", role: "member" });
    mocks.getQueries.mockResolvedValue([]);
    mocks.getQueryStats.mockResolvedValue({ totalQueries: 0, totalCreditsUsed: 0, avgLatency: 0, totalCarbonSaved: 0 });

    await GET(getRequest());

    expect(mocks.getQueries).toHaveBeenCalledWith("owner-1", 500, 0);
    expect(mocks.getQueryStats).toHaveBeenCalledWith("owner-1");
  });

  it("requires authentication", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);

    const res = await GET(getRequest());

    expect(res.status).toBe(401);
  });
});

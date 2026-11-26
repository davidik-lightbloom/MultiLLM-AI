import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  createTrainingJob: vi.fn(),
  getTrainingJobs: vi.fn(),
  updateTrainingJob: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({
  getAuthenticatedUserId: mocks.getAuthenticatedUserId,
}));
vi.mock("@/lib/supabase/services", () => ({
  createTrainingJob: mocks.createTrainingJob,
  getTrainingJobs: mocks.getTrainingJobs,
  updateTrainingJob: mocks.updateTrainingJob,
}));

import { GET, POST } from "./route";

function getRequest() {
  return new NextRequest("http://localhost:3000/api/training");
}
function postRequest(body: unknown) {
  return new NextRequest("http://localhost:3000/api/training", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/training", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires authentication", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);

    const res = await GET();

    expect(res.status).toBe(401);
  });
});

describe("POST /api/training", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The training service is not running in unit tests.
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connection refused")));
  });

  it("requires authentication", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue(null);

    const res = await POST(postRequest({}));

    expect(res.status).toBe(401);
    expect(mocks.createTrainingJob).not.toHaveBeenCalled();
  });

  it("creates the job for the signed-in user, clamping out-of-range hyperparameters", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.createTrainingJob.mockResolvedValue({ id: "job-1", status: "pending" });

    await POST(postRequest({ kind: "scorer", epochs: 9999, batch_size: 0 }));

    expect(mocks.createTrainingJob).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "user-1", kind: "scorer", epochs: 100, batch_size: 16, status: "pending" }),
    );
  });

  it("leaves the job pending (not faked as running) when the training service is unreachable", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.createTrainingJob.mockResolvedValue({ id: "job-1", status: "pending" });

    const res = await POST(postRequest({}));

    expect(res.status).toBe(201);
    expect((await res.json()).job.status).toBe("pending");
    expect(mocks.updateTrainingJob).not.toHaveBeenCalled();
  });

  it("returns 500 when the job row cannot be created", async () => {
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.createTrainingJob.mockResolvedValue(null);

    const res = await POST(postRequest({}));

    expect(res.status).toBe(500);
  });
});

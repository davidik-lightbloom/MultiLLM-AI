import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  tryClaimLifecycleEmail: vi.fn(),
  releaseLifecycleEmailClaim: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("@/lib/supabase/services", () => ({
  tryClaimLifecycleEmail: mocks.tryClaimLifecycleEmail,
  releaseLifecycleEmailClaim: mocks.releaseLifecycleEmailClaim,
}));
vi.mock("@/lib/email", () => ({
  sendEmail: mocks.sendEmail,
}));

import { sendWelcomeEmailOnce } from "./lifecycleEmails";

const PROFILE = {
  id: "user-1",
  email: "user@example.com",
  name: "Ada",
  plan: "free" as const,
};

describe("lifecycleEmails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.sendEmail.mockResolvedValue(undefined);
  });

  it("sends the welcome email once a claim succeeds", async () => {
    mocks.tryClaimLifecycleEmail.mockResolvedValue(true);
    await sendWelcomeEmailOnce(PROFILE);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(mocks.tryClaimLifecycleEmail).toHaveBeenCalledWith("user-1", "welcome", "once");
  });

  it("does not send the welcome email a second time (claim already taken)", async () => {
    mocks.tryClaimLifecycleEmail.mockResolvedValue(false);
    await sendWelcomeEmailOnce(PROFILE);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("releases the claim when the send itself fails, so a later attempt can retry", async () => {
    mocks.tryClaimLifecycleEmail.mockResolvedValue(true);
    mocks.sendEmail.mockRejectedValue(new Error("RESEND_API_KEY and EMAIL_FROM must both be set to send email in production."));

    await expect(sendWelcomeEmailOnce(PROFILE)).rejects.toThrow();

    expect(mocks.releaseLifecycleEmailClaim).toHaveBeenCalledWith("user-1", "welcome", "once");
  });
});

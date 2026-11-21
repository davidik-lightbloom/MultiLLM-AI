import { describe, it, expect } from "vitest";
import { decideCreditReset, describeCredits, PLAN_CREDIT_ALLOWANCES } from "./credits";

const NOW = new Date("2026-10-07T00:00:00Z");

describe("decideCreditReset", () => {
  it("resets after the period started more than a month ago", () => {
    const decision = decideCreditReset({
      plan: "pro",
      creditsPeriodStart: "2026-09-01T00:00:00Z",
      isDemoAccount: false,
      now: NOW,
    });
    expect(decision.shouldReset).toBe(true);
    expect(decision.newAllowance).toBe(PLAN_CREDIT_ALLOWANCES.pro);
  });

  it("does not reset within a month of the period start", () => {
    const decision = decideCreditReset({
      plan: "pro",
      creditsPeriodStart: "2026-09-25T00:00:00Z",
      isDemoAccount: false,
      now: NOW,
    });
    expect(decision.shouldReset).toBe(false);
    expect(decision.newAllowance).toBeUndefined();
  });

  it("never resets a demo/trial account, no matter how old its period is", () => {
    const decision = decideCreditReset({
      plan: "pro",
      creditsPeriodStart: "2020-01-01T00:00:00Z",
      isDemoAccount: true,
      now: NOW,
    });
    expect(decision.shouldReset).toBe(false);
  });

  it("gives each plan its own allowance", () => {
    expect(PLAN_CREDIT_ALLOWANCES.free).toBe(100);
    expect(PLAN_CREDIT_ALLOWANCES.pro).toBe(10000);
    expect(PLAN_CREDIT_ALLOWANCES.enterprise).toBe(100000);
  });
});

describe("describeCredits", () => {
  it("shows the balance with thousands separators", () => {
    expect(describeCredits(10000, "pro")).toEqual({ remaining: 10000, low: false, empty: false, label: "10,000 credits left" });
  });

  it("uses the singular for exactly one credit", () => {
    expect(describeCredits(1, "pro").label).toBe("1 credit left");
  });

  it("warns below a fifth of the plan allowance, per plan", () => {
    // Free allowance is 100: 19 is low, 20 is not.
    expect(describeCredits(19, "free").low).toBe(true);
    expect(describeCredits(20, "free").low).toBe(false);
    // The same 500 credits is plenty on free but low on pro (10,000 allowance).
    expect(describeCredits(500, "free").low).toBe(false);
    expect(describeCredits(500, "pro").low).toBe(true);
    expect(describeCredits(500, "pro").label).toBe("500 credits left");
  });

  it("reports empty, not low, at zero", () => {
    expect(describeCredits(0, "free")).toEqual({ remaining: 0, low: false, empty: true, label: "Out of credits" });
  });

  it("clamps negatives and rounds fractions down", () => {
    expect(describeCredits(-5, "free").empty).toBe(true);
    expect(describeCredits(41.9, "pro").remaining).toBe(41);
  });

  it("treats a missing or non-numeric balance as empty rather than showing NaN", () => {
    for (const bad of [undefined, null, NaN, Infinity]) {
      const status = describeCredits(bad as never, "pro");
      expect(status.empty).toBe(true);
      expect(status.label).toBe("Out of credits");
    }
  });

  it("falls back to the free allowance for an unknown or missing plan", () => {
    expect(describeCredits(15, "mystery").low).toBe(true); // 15 < 20% of 100
    expect(describeCredits(15, undefined).low).toBe(true);
    expect(describeCredits(15, "constructor").low).toBe(true); // not an own plan key
  });
});

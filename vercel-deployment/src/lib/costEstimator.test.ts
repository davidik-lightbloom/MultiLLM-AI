import { describe, it, expect } from "vitest";
import { estimateTokens, estimateQueryCost, formatCostEstimate } from "./costEstimator";

describe("estimateTokens", () => {
  it("is zero for empty text", () => {
    expect(estimateTokens("")).toBe(0);
  });

  it("estimates roughly 4 characters per token, minimum 1", () => {
    expect(estimateTokens("a")).toBe(1);
    expect(estimateTokens("a".repeat(40))).toBe(10);
  });
});

describe("estimateQueryCost", () => {
  it("is free and single-provider when local-only is on, regardless of prompt", () => {
    const estimate = estimateQueryCost("Write a python function", ["openai", "gemini"], true);
    expect(estimate.totalUsd).toBe(0);
    expect(estimate.providerCount).toBe(1);
    expect(estimate.localOnly).toBe(true);
  });

  it("narrows to the category's recommended providers when available", () => {
    const estimate = estimateQueryCost("Write a python function that raises an exception", ["openai", "gemini", "mistral", "groq"], false);
    expect(estimate.category).toBe("code");
    expect(estimate.providerCount).toBeLessThan(4);
    expect(estimate.totalUsd).toBeGreaterThan(0);
  });

  it("falls back to the available pool when none of the recommended providers are available", () => {
    const estimate = estimateQueryCost("Write a python function", ["mistral"], false);
    expect(estimate.providerCount).toBe(1);
    expect(estimate.perProvider[0].label).toMatch(/Mistral/);
  });

  it("scales cost with prompt length", () => {
    const short = estimateQueryCost("hi", ["openai"], false);
    const long = estimateQueryCost("hi ".repeat(500), ["openai"], false);
    expect(long.totalUsd).toBeGreaterThan(short.totalUsd);
  });
});

describe("estimateQueryCost bot-call capping", () => {
  const ALL = ["openai", "gemini", "mistral", "groq"] as const;

  it("caps a routed category at its max_bots instead of billing every provider", () => {
    // "factual" lists 5 providers in priority order but ROUTING_RULES caps it
    // at max_bots=3. Billing per provider (the old behaviour) overestimated
    // this by 33%.
    const estimate = estimateQueryCost("what is the capital of France", [...ALL], false);
    expect(estimate.category).toBe("factual");
    expect(estimate.callCount).toBe(3);
  });

  it("bills a 'code' prompt as 2 calls, matching max_bots=2", () => {
    const estimate = estimateQueryCost("why am I getting this traceback", [...ALL], false);
    expect(estimate.category).toBe("code");
    expect(estimate.callCount).toBe(2);
  });

  it("costs a capped category strictly less than the same prompt uncapped would", () => {
    // Guards the actual regression: the capped "code" fan-out (2 calls) must
    // come out cheaper than an unclassified prompt's full 4-bot fan-out.
    const capped = estimateQueryCost("why am I getting this traceback", [...ALL], false);
    const uncapped = estimateQueryCost("hello there", [...ALL], false);
    expect(uncapped.category).toBe("general");
    expect(uncapped.callCount).toBe(4);
    expect(capped.totalUsd).toBeLessThan(uncapped.totalUsd);
  });

  it("raises an uncapped prompt's fan-out in deep mode, but not a capped one", () => {
    // main.py: deep mode jumps bot_count to MAX_PARALLEL_BOTS (8), but
    // route_prompt still clamps to min(bot_count, max_bots).
    expect(estimateQueryCost("hello there", [...ALL], false, "deep").callCount).toBe(8);
    expect(estimateQueryCost("why am I getting this traceback", [...ALL], false, "deep").callCount).toBe(2);
  });

  it("bills one provider twice rather than under-counting calls", () => {
    // Only Mistral available, but "code" still fans out to 2 bots -- they
    // both land on Mistral instead of the fan-out shrinking to 1.
    const estimate = estimateQueryCost("why am I getting this traceback", ["mistral"], false);
    expect(estimate.callCount).toBe(2);
    expect(estimate.providerCount).toBe(1);
    expect(estimate.perProvider).toHaveLength(1);
    expect(estimate.totalUsd).toBeCloseTo(estimate.perProvider[0].usd);
  });

  it("scales total cost linearly with call count", () => {
    // Same prompt, same single provider, so the only difference is the
    // fan-out: general is 4 bots in fast mode and 8 in deep. Asserts the
    // per-call multiplication actually happens, without depending on the
    // module's internal token/pricing constants.
    const fast = estimateQueryCost("hello there", ["mistral"], false, "fast");
    const deep = estimateQueryCost("hello there", ["mistral"], false, "deep");
    expect(fast.callCount).toBe(4);
    expect(deep.callCount).toBe(8);
    expect(deep.totalUsd).toBeCloseTo(fast.totalUsd * 2);
  });

  it("stays free in local-only mode", () => {
    const estimate = estimateQueryCost("what is the capital of France", [...ALL], true);
    expect(estimate.totalUsd).toBe(0);
    expect(estimate.callCount).toBe(1);
  });
});

describe("formatCostEstimate", () => {
  it("reads as a no-cost message for local-only", () => {
    const estimate = estimateQueryCost("hello", null, true);
    expect(formatCostEstimate(estimate)).toBe("Local mode: no API cost");
  });

  it("reads as '~$X across N models' otherwise", () => {
    const estimate = estimateQueryCost("Explain quantum computing", ["openai", "gemini"], false);
    expect(formatCostEstimate(estimate)).toMatch(/^(~\$|<\$)/);
    expect(formatCostEstimate(estimate)).toMatch(/models?$/);
  });
});

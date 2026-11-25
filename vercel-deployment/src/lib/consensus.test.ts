import { describe, it, expect } from "vitest";
import { summarizeConsensus, formatScore, describeFailure } from "./consensus";

describe("summarizeConsensus", () => {
  it("counts answers, distinct providers and the score range", () => {
    const s = summarizeConsensus(
      [
        { provider_name: "Google Gemini", total_score: 0.62 },
        { provider_name: "Google Gemini", total_score: 0.81 },
        { provider_name: "Mistral", total_score: 0.7 },
      ],
      []
    );
    expect(s.answered).toBe(3);
    expect(s.providers).toEqual(["Google Gemini", "Mistral"]);
    expect(s.scoreRange).toEqual({ min: 0.62, max: 0.81 });
    expect(s.failed).toBe(0);
    expect(s.headline).toBe("3 answers from 2 providers");
  });

  it("mentions failures in the headline", () => {
    const s = summarizeConsensus([{ provider_name: "Mistral", total_score: 0.5 }], [{ reason: "timeout" }, {}]);
    expect(s.failed).toBe(2);
    expect(s.headline).toBe("1 answer from 1 provider · 2 failed");
  });

  it("uses singular wording for one answer and one provider", () => {
    expect(summarizeConsensus([{ provider_name: "Mistral" }], []).headline).toBe("1 answer from 1 provider");
  });

  it("returns a null score range when nothing has a numeric score", () => {
    expect(summarizeConsensus([{ provider_name: "Mistral" }, { total_score: NaN }], []).scoreRange).toBeNull();
  });

  it("survives null, undefined and non-array input", () => {
    for (const bad of [null, undefined, "x" as never, 5 as never]) {
      const s = summarizeConsensus(bad, bad);
      expect(s.answered).toBe(0);
      expect(s.failed).toBe(0);
      expect(s.headline).toBe("0 answers from 0 providers");
    }
  });

  it("ignores blank or missing provider names", () => {
    const s = summarizeConsensus([{ provider_name: "" }, {}, { provider_name: "Groq" }], []);
    expect(s.providers).toEqual(["Groq"]);
  });
});

describe("formatScore", () => {
  it("renders a rounded percentage", () => {
    expect(formatScore(0.624)).toBe("62%");
    expect(formatScore(0)).toBe("0%");
    expect(formatScore(1)).toBe("100%");
  });

  it("clamps out-of-range values and dashes out non-numbers", () => {
    expect(formatScore(1.3)).toBe("100%");
    expect(formatScore(-0.2)).toBe("0%");
    expect(formatScore(undefined)).toBe("–");
    expect(formatScore(NaN)).toBe("–");
  });
});

describe("describeFailure", () => {
  it("translates known reasons", () => {
    expect(describeFailure({ provider_name: "Mistral", reason: "rate_limited" })).toBe("Mistral rate limited");
    expect(describeFailure({ provider_name: "Groq", reason: "timeout" })).toBe("Groq timed out");
    expect(describeFailure({ provider_name: "Gemini", reason: "error" })).toBe("Gemini returned an error");
  });

  it("passes unknown reasons through and falls back on missing fields", () => {
    expect(describeFailure({ provider_name: "X", reason: "quota" })).toBe("X quota");
    expect(describeFailure({ bot_name: "Analyst" })).toBe("Analyst failed");
    expect(describeFailure({})).toBe("A provider failed");
  });
});

describe("wordingOverlap", () => {
  const answer = (text: string) => ({ provider_name: "P", text });

  it("is null with fewer than two answers", () => {
    expect(summarizeConsensus([answer("one")], []).wordingOverlap).toBeNull();
    expect(summarizeConsensus([], []).wordingOverlap).toBeNull();
  });

  it("is 1 for identical wording and 0 for disjoint wording", () => {
    expect(summarizeConsensus([answer("a b c"), answer("a b c")], []).wordingOverlap).toBe(1);
    expect(summarizeConsensus([answer("a b"), answer("c d")], []).wordingOverlap).toBe(0);
  });

  it("measures words, not meaning: opposite claims in the same words score high", () => {
    const summary = summarizeConsensus([answer("it is safe to take"), answer("it is not safe to take")], []);
    expect(summary.wordingOverlap).toBeGreaterThan(0.8);
  });

  it("ignores empty answers", () => {
    expect(summarizeConsensus([answer("a b"), { provider_name: "Q", text: "" }], []).wordingOverlap).toBeNull();
  });
});

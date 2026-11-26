import { describe, expect, it } from "vitest";
import { CHECK_LIMITS, needsAttention, parseCheckReport, reportToMarkdown, validateCheckInput } from "./check";

describe("validateCheckInput", () => {
  it("accepts a draft with no sources", () => {
    expect(validateCheckInput({ draft: "A claim." })).toEqual({
      ok: true,
      value: { draft: "A claim.", sources: [], verifiers: undefined, privacyRedaction: undefined },
    });
  });

  it("rejects missing, blank and oversized drafts", () => {
    for (const body of [null, {}, { draft: 5 }, { draft: "  " }, { draft: "x".repeat(CHECK_LIMITS.draftChars + 1) }]) {
      expect(validateCheckInput(body).ok).toBe(false);
    }
    expect(validateCheckInput({ draft: "x".repeat(CHECK_LIMITS.draftChars) }).ok).toBe(true);
  });

  it("trims labels, drops blank sources and accepts plain strings as sources", () => {
    const result = validateCheckInput({ draft: "d", sources: [{ label: "  Report  ", text: "body" }, { text: " " }, "bare text"] });
    expect(result).toMatchObject({ ok: true, value: { sources: [{ label: "Report", text: "body" }, { label: "", text: "bare text" }] } });
  });

  it("rejects too many or too long sources and malformed lists", () => {
    expect(validateCheckInput({ draft: "d", sources: Array(CHECK_LIMITS.sources + 1).fill({ text: "t" }) }).ok).toBe(false);
    expect(validateCheckInput({ draft: "d", sources: [{ text: "x".repeat(CHECK_LIMITS.sourceChars + 1) }] }).ok).toBe(false);
    expect(validateCheckInput({ draft: "d", sources: "nope" }).ok).toBe(false);
    expect(validateCheckInput({ draft: "d", sources: [42] }).ok).toBe(false);
  });

  it("clamps verifiers and ignores non-integers", () => {
    expect((validateCheckInput({ draft: "d", verifiers: 99 }) as any).value.verifiers).toBe(3);
    expect((validateCheckInput({ draft: "d", verifiers: 0 }) as any).value.verifiers).toBe(1);
    expect((validateCheckInput({ draft: "d", verifiers: 1.5 }) as any).value.verifiers).toBeUndefined();
    expect((validateCheckInput({ draft: "d", verifiers: "2" }) as any).value.verifiers).toBeUndefined();
  });
});

describe("parseCheckReport", () => {
  const claim = (over: Record<string, unknown> = {}) => ({
    id: 1,
    claim: "Founded in 2012.",
    cites: ["S1"],
    basis: "source",
    verdict: "supported",
    agreement: 1,
    support_share: 1,
    status: "agreed",
    evidence: { source: "S1", quote: "founded in 2012", verifier: "A" },
    citation: "supported",
    judgments: [{ verifier: "A", verdict: "supported", source: "S1", quote: "founded in 2012", quote_check: "verified", note: "ok" }],
    ...over,
  });

  it("returns a typed report with camelCase fields", () => {
    const report = parseCheckReport({ claims: [claim()], confidence: 0.9, confidence_note: "n", basis: "source", verifiers: { requested: 2, answered: ["A"], single: true }, calls: 3 })!;
    expect(report.claims[0]).toMatchObject({ supportShare: 1, citation: "supported", evidence: { quote: "founded in 2012" } });
    expect(report.claims[0].judgments[0].quoteCheck).toBe("verified");
    expect(report.verifiers.single).toBe(true);
  });

  it("recomputes confidence from the claims instead of trusting the server's number", () => {
    const report = parseCheckReport({ confidence: 0.99, claims: [claim({ support_share: 1 }), claim({ id: 2, claim: "Second.", support_share: 0 })] })!;
    expect(report.confidence).toBe(0.5);
  });

  it("ignores unjudged claims when averaging, and reports null when none were judged", () => {
    const unjudged = claim({ id: 2, claim: "Never judged.", support_share: null, status: "unjudged" });
    expect(parseCheckReport({ claims: [claim({ support_share: 1 }), unjudged] })!.confidence).toBe(1);
    expect(parseCheckReport({ claims: [unjudged] })!.confidence).toBeNull();
  });

  it("clamps out-of-range numbers and falls back on unknown enum values", () => {
    const report = parseCheckReport({ claims: [claim({ agreement: 7, support_share: -3, verdict: "definitely", status: "?", citation: "weird" })] })!;
    expect(report.claims[0]).toMatchObject({ agreement: 1, supportShare: 0, verdict: "unclear", status: "unjudged", citation: null });
  });

  it("rejects anything that is not a report", () => {
    for (const raw of [null, "x", 5, {}, { claims: "no" }, { claims: [] }, { claims: [{ nope: 1 }] }]) {
      expect(parseCheckReport(raw)).toBeNull();
    }
  });

  it("keeps hostile text as inert, bounded strings", () => {
    const report = parseCheckReport({ claims: [claim({ claim: "<img src=x onerror=alert(1)>" + "y".repeat(5000) })] })!;
    expect(report.claims[0].claim.length).toBeLessThanOrEqual(400);
    expect(typeof report.claims[0].claim).toBe("string");
  });
});

describe("needsAttention and reportToMarkdown", () => {
  const base = {
    claims: [
      { id: 1, claim: "Founded in 2012.", cites: ["S1"], basis: "source", verdict: "supported", agreement: 1, support_share: 1, status: "agreed", evidence: { source: "S1", quote: "founded in 2012", verifier: "A" }, citation: "supported", judgments: [] },
      { id: 2, claim: "400 staff.", cites: [], basis: "source", verdict: "contradicted", agreement: 0.5, support_share: 0, status: "split", evidence: null, citation: null, judgments: [] },
      { id: 3, claim: "Grew 12%.", cites: ["S2"], basis: "source", verdict: "supported", agreement: 1, support_share: 1, status: "agreed", evidence: null, citation: "not_in_cited", judgments: [] },
    ],
  };

  it("flags anything other than a unanimous, well-cited support", () => {
    const report = parseCheckReport(base)!;
    expect(report.claims.map(needsAttention)).toEqual([false, true, true]);
  });

  it("writes a readable plain-text report including disagreements, citation problems and quotes", () => {
    const md = reportToMarkdown(parseCheckReport({ ...base, confidence_note: "uncalibrated" })!);
    expect(md).toContain("3 claims: 2 supported, 1 contradicted.");
    expect(md).toContain("1. [Supported] Founded in 2012.");
    expect(md).toContain('S1: "founded in 2012"');
    expect(md).toContain("The checking models disagreed.");
    expect(md).toContain("Supported, but not by the source it cites.");
  });

  it("says so when no sources were provided", () => {
    const md = reportToMarkdown(parseCheckReport({ ...base, basis: "model_knowledge" })!);
    expect(md).toContain("general knowledge only");
  });
});

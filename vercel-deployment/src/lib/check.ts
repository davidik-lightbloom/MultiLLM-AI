// Check mode: input validation and the typed shape of a report.
//
// The limits mirror api/query-ensemble/check_engine.py, which is the authority;
// they are repeated here so an oversized paste is refused before a provider call is
// spent or a model is called.

export const CHECK_LIMITS = {
  draftChars: 8000,
  sources: 8,
  sourceChars: 6000,
  labelChars: 80,
  verifiers: 3,
} as const;

export interface CheckSourceInput {
  label: string;
  text: string;
}

export interface CheckInput {
  draft: string;
  sources: CheckSourceInput[];
  verifiers?: number;
  privacyRedaction?: boolean;
}

export type CheckInputResult = { ok: true; value: CheckInput } | { ok: false; error: string };

export function validateCheckInput(body: unknown): CheckInputResult {
  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  if (typeof data.draft !== "string" || !data.draft.trim()) {
    return { ok: false, error: "Paste a draft to check." };
  }
  if (data.draft.length > CHECK_LIMITS.draftChars) {
    return { ok: false, error: `The draft may be at most ${CHECK_LIMITS.draftChars.toLocaleString("en-US")} characters.` };
  }

  const sources: CheckSourceInput[] = [];
  if (data.sources !== undefined && data.sources !== null) {
    if (!Array.isArray(data.sources)) return { ok: false, error: "sources must be a list." };
    if (data.sources.length > CHECK_LIMITS.sources) {
      return { ok: false, error: `At most ${CHECK_LIMITS.sources} sources are allowed.` };
    }
    for (const item of data.sources) {
      const src = (typeof item === "string" ? { text: item } : item) as Record<string, unknown> | null;
      if (!src || typeof src !== "object") return { ok: false, error: "Each source must have a text field." };
      if (typeof src.text !== "string" || !src.text.trim()) continue; // a blank box is not a source
      if (src.text.length > CHECK_LIMITS.sourceChars) {
        return { ok: false, error: `Each source may be at most ${CHECK_LIMITS.sourceChars.toLocaleString("en-US")} characters.` };
      }
      const label = typeof src.label === "string" ? src.label.trim().slice(0, CHECK_LIMITS.labelChars) : "";
      sources.push({ label, text: src.text });
    }
  }

  const verifiers =
    typeof data.verifiers === "number" && Number.isInteger(data.verifiers)
      ? Math.min(CHECK_LIMITS.verifiers, Math.max(1, data.verifiers))
      : undefined;

  return {
    ok: true,
    value: {
      draft: data.draft,
      sources,
      verifiers,
      privacyRedaction: typeof data.privacy_redaction === "boolean" ? data.privacy_redaction : undefined,
    },
  };
}

// ---- the report ------------------------------------------------------------

export type Verdict = "supported" | "contradicted" | "unsupported" | "unclear" | "unverified";
export type Citation = "supported" | "not_in_cited" | "not_supported" | "not_provided";
export type ClaimStatus = "agreed" | "split" | "single" | "unjudged";

export interface CheckJudgment {
  verifier: string;
  verdict: Verdict;
  source: string | null;
  quote: string | null;
  /** "verified": the quote is word for word in the pasted source. "not_found": it was not, and was discarded. */
  quoteCheck: "verified" | "not_found" | null;
  note: string;
}

export interface CheckClaim {
  id: number;
  claim: string;
  cites: string[];
  basis: "source" | "model_knowledge";
  verdict: Verdict;
  /** Share of verifiers that gave the winning verdict, 0..1. */
  agreement: number | null;
  /** Share of verifiers that found the claim supported, 0..1. */
  supportShare: number | null;
  status: ClaimStatus;
  evidence: { source: string; quote: string; verifier: string } | null;
  citation: Citation | null;
  judgments: CheckJudgment[];
}

export interface CheckReport {
  claims: CheckClaim[];
  /** Mean support share. Agreement among verifiers, not a probability of being right. */
  confidence: number | null;
  confidenceNote: string;
  basis: "source" | "model_knowledge";
  extraction: "model" | "sentences";
  verifiers: { requested: number; answered: string[]; single: boolean };
  providerFailures: { providerName: string; reason: string }[];
  calls: number;
  sources: { id: string; label: string }[];
  requestId: string | null;
}

const VERDICTS: Verdict[] = ["supported", "contradicted", "unsupported", "unclear", "unverified"];
const CITATIONS: Citation[] = ["supported", "not_in_cited", "not_supported", "not_provided"];
const STATUSES: ClaimStatus[] = ["agreed", "split", "single", "unjudged"];

const text = (v: unknown, max = 600): string => (typeof v === "string" ? v.slice(0, max) : "");
const share = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null;
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

/**
 * A well-formed report, or null. The server validates this already, but the
 * body is model output relayed over the network, so the shape is checked again
 * before anything is rendered, and the headline confidence is recomputed from
 * the claims rather than trusted.
 */
export function parseCheckReport(raw: unknown): CheckReport | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, any>;
  if (!Array.isArray(data.claims)) return null;

  const claims: CheckClaim[] = [];
  for (const c of data.claims) {
    if (!c || typeof c !== "object" || !text(c.claim)) continue;
    const judgments: CheckJudgment[] = (Array.isArray(c.judgments) ? c.judgments : [])
      .filter((j: any) => j && typeof j === "object" && text(j.verifier))
      .map((j: any) => ({
        verifier: text(j.verifier, 80),
        verdict: oneOf(j.verdict, VERDICTS, "unclear"),
        source: typeof j.source === "string" ? text(j.source, 8) : null,
        quote: typeof j.quote === "string" ? text(j.quote, 400) : null,
        quoteCheck: j.quote_check === "verified" || j.quote_check === "not_found" ? j.quote_check : null,
        note: text(j.note, 200),
      }));
    const ev = c.evidence;
    claims.push({
      id: typeof c.id === "number" ? c.id : claims.length + 1,
      claim: text(c.claim, 400),
      cites: Array.isArray(c.cites) ? c.cites.filter((x: unknown) => typeof x === "string").map((x: string) => text(x, 8)) : [],
      basis: c.basis === "model_knowledge" ? "model_knowledge" : "source",
      verdict: oneOf(c.verdict, VERDICTS, "unclear"),
      agreement: share(c.agreement),
      supportShare: share(c.support_share),
      status: oneOf(c.status, STATUSES, "unjudged"),
      evidence:
        ev && typeof ev === "object" && text(ev.quote)
          ? { source: text(ev.source, 8), quote: text(ev.quote, 400), verifier: text(ev.verifier, 80) }
          : null,
      citation: CITATIONS.includes(c.citation) ? c.citation : null,
      judgments,
    });
  }
  if (claims.length === 0) return null;

  const judged = claims.filter((c) => c.supportShare !== null);
  const confidence = judged.length ? judged.reduce((sum, c) => sum + (c.supportShare as number), 0) / judged.length : null;
  const v = data.verifiers && typeof data.verifiers === "object" ? data.verifiers : {};

  return {
    claims,
    confidence,
    confidenceNote: text(data.confidence_note, 400),
    basis: data.basis === "model_knowledge" ? "model_knowledge" : "source",
    extraction: data.extraction === "sentences" ? "sentences" : "model",
    verifiers: {
      requested: typeof v.requested === "number" ? v.requested : 0,
      answered: Array.isArray(v.answered) ? v.answered.filter((x: unknown) => typeof x === "string").map((x: string) => text(x, 80)) : [],
      single: v.single === true,
    },
    providerFailures: (Array.isArray(data.provider_failures) ? data.provider_failures : [])
      .filter((f: any) => f && typeof f === "object")
      .map((f: any) => ({ providerName: text(f.provider_name, 80), reason: text(f.reason, 20) })),
    calls: typeof data.calls === "number" ? data.calls : 0,
    sources: (Array.isArray(data.sources) ? data.sources : [])
      .filter((s: any) => s && typeof s === "object" && text(s.id))
      .map((s: any) => ({ id: text(s.id, 8), label: text(s.label, 80) })),
    requestId: typeof data.request_id === "string" ? data.request_id : null,
  };
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  supported: "Supported",
  contradicted: "Contradicted",
  unsupported: "Not supported",
  unclear: "Unclear",
  unverified: "Unverified",
};

export const CITATION_LABEL: Record<Citation, string> = {
  supported: "Supported by the source it cites",
  not_in_cited: "Supported, but not by the source it cites",
  not_supported: "The source it cites does not support it",
  not_provided: "Cites a source you did not paste",
};

/** Whether a claim deserves a human's attention: anything but a unanimous, well-cited "supported". */
export function needsAttention(claim: CheckClaim): boolean {
  return (
    claim.verdict !== "supported" ||
    claim.status === "split" ||
    claim.status === "unjudged" ||
    (claim.citation !== null && claim.citation !== "supported")
  );
}

/** A plain-text report for pasting into a client document or ticket. */
export function reportToMarkdown(report: CheckReport): string {
  const lines: string[] = ["# Claim check", ""];
  const counts = new Map<Verdict, number>();
  for (const c of report.claims) counts.set(c.verdict, (counts.get(c.verdict) ?? 0) + 1);
  lines.push(
    `${report.claims.length} claims: ` +
      VERDICTS.filter((v) => counts.get(v)).map((v) => `${counts.get(v)} ${VERDICT_LABEL[v].toLowerCase()}`).join(", ") +
      ".",
  );
  if (report.confidence !== null) {
    lines.push(`Agreement-based support: ${Math.round(report.confidence * 100)}% (${report.confidenceNote || "uncalibrated"})`);
  }
  if (report.basis === "model_knowledge") {
    lines.push("No sources were provided: checked against the models' general knowledge only.");
  }
  lines.push("");
  for (const c of report.claims) {
    lines.push(`${c.id}. [${VERDICT_LABEL[c.verdict]}] ${c.claim}`);
    if (c.status === "split") lines.push("   - The checking models disagreed.");
    if (c.citation && c.citation !== "supported") lines.push(`   - ${CITATION_LABEL[c.citation]}.`);
    if (c.evidence) lines.push(`   - ${c.evidence.source}: "${c.evidence.quote}"`);
  }
  return lines.join("\n");
}

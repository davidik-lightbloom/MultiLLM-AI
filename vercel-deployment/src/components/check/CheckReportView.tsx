"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, HelpCircle, X } from "lucide-react";
import { toast } from "react-hot-toast";
import {
  CITATION_LABEL,
  VERDICT_LABEL,
  needsAttention,
  reportToMarkdown,
  type CheckClaim,
  type CheckReport,
  type Verdict,
} from "@/lib/check";

// Every string rendered here (claims, notes, quotes, verifier names) is model
// output or the user's own paste, so it is shown as plain text, never as HTML
// or Markdown.

const TONE: Record<Verdict, { badge: string; icon: typeof Check }> = {
  supported: { badge: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: Check },
  contradicted: { badge: "border-red-200 bg-red-50 text-red-800", icon: X },
  unsupported: { badge: "border-amber-200 bg-amber-50 text-amber-800", icon: AlertTriangle },
  unverified: { badge: "border-amber-200 bg-amber-50 text-amber-800", icon: AlertTriangle },
  unclear: { badge: "border-ink-200 bg-ink-50 text-ink-600", icon: HelpCircle },
};

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const { badge, icon: Icon } = TONE[verdict];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${badge}`}>
      <Icon aria-hidden className="h-3 w-3" />
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

function ClaimRow({ claim, report }: { claim: CheckClaim; report: CheckReport }) {
  const [open, setOpen] = useState(claim.status === "split");
  const attention = needsAttention(claim);
  const sourceLabel = (id: string | null) => {
    if (!id) return "";
    const label = report.sources.find((s) => s.id === id)?.label;
    return label ? `${id} (${label})` : id;
  };

  return (
    <li className={`rounded-lg border p-4 ${attention ? "border-amber-200" : "border-ink-200"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 flex-1 text-sm text-ink-700">
          <span className="mr-2 font-mono text-xs text-ink-400">{claim.id}</span>
          {claim.claim}
        </p>
        <VerdictBadge verdict={claim.verdict} />
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
        {claim.status === "split" && (
          <span className="font-medium text-amber-700">The checking models disagreed</span>
        )}
        {claim.status === "single" && <span>Only one model judged this</span>}
        {claim.status === "unjudged" && <span className="font-medium text-amber-700">No model judged this claim</span>}
        {claim.agreement !== null && claim.status !== "single" && claim.status !== "unjudged" && (
          <span className="font-mono">{Math.round(claim.agreement * 100)}% of models agree</span>
        )}
        {claim.citation && (
          <span className={claim.citation === "supported" ? "text-emerald-700" : "font-medium text-amber-700"}>
            {CITATION_LABEL[claim.citation]}
          </span>
        )}
      </div>

      {claim.evidence && (
        <blockquote className="mt-3 border-l-2 border-ink-200 pl-3 text-sm text-ink-600">
          <p className="whitespace-pre-wrap break-words">“{claim.evidence.quote}”</p>
          <footer className="mt-1 font-mono text-xs text-ink-400">
            {sourceLabel(claim.evidence.source)} · found word for word in your pasted text
          </footer>
        </blockquote>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-3 text-xs font-medium text-ink-700 hover:underline"
      >
        {open ? "Hide each model's verdict" : "Show each model's verdict"}
      </button>
      {open && (
        <ul className="mt-2 space-y-2">
          {claim.judgments.map((j, i) => (
            <li key={i} className="rounded-md bg-ink-50 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-ink-700">{j.verifier}</span>
                <VerdictBadge verdict={j.verdict} />
              </div>
              {j.note && <p className="mt-1 text-ink-500">{j.note}</p>}
              {j.quoteCheck === "not_found" && (
                <p className="mt-1 text-amber-700">
                  This model cited a passage that is not in your text, so its verdict was not counted as supported.
                </p>
              )}
              {j.quoteCheck === "verified" && j.quote && (
                <p className="mt-1 break-words text-ink-500">
                  {sourceLabel(j.source)}: “{j.quote}”
                </p>
              )}
            </li>
          ))}
          {claim.judgments.length === 0 && <li className="text-xs text-ink-400">No verdicts were returned for this claim.</li>}
        </ul>
      )}
    </li>
  );
}

export default function CheckReportView({ report }: { report: CheckReport }) {
  const [onlyIssues, setOnlyIssues] = useState(false);
  const issues = report.claims.filter(needsAttention).length;
  const shown = onlyIssues ? report.claims.filter(needsAttention) : report.claims;
  const pct = report.confidence === null ? null : Math.round(report.confidence * 100);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportToMarkdown(report));
      toast.success("Report copied");
    } catch {
      toast.error("Couldn't copy to the clipboard");
    }
  };

  return (
    <section aria-label="Claim check report" className="mt-6">
      <div className="surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Result</p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-ink-700">
              {issues === 0
                ? "Every claim was supported."
                : `${issues} of ${report.claims.length} ${report.claims.length === 1 ? "claim needs" : "claims need"} a closer look.`}
            </p>
          </div>
          {pct !== null && (
            <div className="text-right" title={report.confidenceNote}>
              <p className="font-mono text-2xl text-ink-700">{pct}%</p>
              <p className="text-xs text-ink-500">model agreement that claims hold</p>
            </div>
          )}
        </div>

        {/* The number is easy to over-read, so what it is and is not stays next to it. */}
        <p className="mt-3 text-xs text-ink-500">
          This is how much the checking models agreed, not the chance the draft is right. It has not been calibrated
          against known answers yet.
          {report.basis === "model_knowledge" &&
            " You pasted no sources, so the models judged from general knowledge alone and can all be wrong together."}
        </p>
        {report.verifiers.single && (
          <p className="mt-2 text-xs font-medium text-amber-700">
            Only one model answered, so there is no agreement to measure here.
          </p>
        )}
        {report.extraction === "sentences" && (
          <p className="mt-2 text-xs text-ink-500">
            The claims were split out by sentence because the extraction model did not answer.
          </p>
        )}
        {report.providerFailures.length > 0 && (
          <p className="mt-2 text-xs text-ink-500">
            {report.providerFailures.length} checking {report.providerFailures.length === 1 ? "model" : "models"} did not
            answer ({report.providerFailures.map((f) => `${f.providerName}: ${f.reason}`).join(", ")}).
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={copy} className="btn-secondary">
            <Copy className="h-4 w-4" />
            Copy report
          </button>
          {issues > 0 && issues < report.claims.length && (
            <label className="flex items-center gap-2 text-sm text-ink-600">
              <input type="checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} />
              Show only claims that need a look
            </label>
          )}
          <span className="font-mono text-xs text-ink-400">{report.calls} model calls</span>
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {shown.map((claim) => (
          <ClaimRow key={claim.id} claim={claim} report={report} />
        ))}
      </ul>
    </section>
  );
}

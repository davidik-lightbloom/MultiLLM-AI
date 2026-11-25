"use client";

import { useState } from "react";
import { ChevronDown, AlertTriangle } from "lucide-react";
import {
  summarizeConsensus,
  formatScore,
  describeFailure,
  type Candidate,
  type ProviderFailure,
} from "@/lib/consensus";

interface Props {
  candidates: Candidate[];
  failures: ProviderFailure[];
  routing?: { category?: string; mode?: string } | null;
}

const PREVIEW_CHARS = 280;

// All three sub-scores are "higher is better": the bias score is a penalty on
// absolute wording, so a high value means fewer such claims (see
// knowledge_sources/scoring.md).
const SUB_SCORES: { key: "source_score" | "bias_score" | "clarity_score"; label: string; hint: string }[] = [
  { key: "source_score", label: "Sources", hint: "How well the answer is supported by the retrieved sources" },
  { key: "bias_score", label: "Bias", hint: "Higher is better: it penalizes absolute wording like 'always' or 'never'" },
  { key: "clarity_score", label: "Clarity", hint: "Length and structure" },
];

function ScoreBar({ label, hint, value }: { label: string; hint: string; value: number | undefined }) {
  const pct = typeof value === "number" && Number.isFinite(value) ? Math.round(Math.min(1, Math.max(0, value)) * 100) : null;
  return (
    <div title={hint} className="min-w-0">
      <div className="mb-1 flex justify-between text-xs text-ink-500">
        <span>{label}</span>
        <span className="font-mono">{formatScore(value)}</span>
      </div>
      <div
        role="meter"
        aria-label={`${label} score`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct ?? undefined}
        className="h-1.5 overflow-hidden rounded-full bg-ink-100"
      >
        <div className="h-full rounded-full bg-ink-700" style={{ width: `${pct ?? 0}%` }} />
      </div>
    </div>
  );
}

function CandidateCard({ candidate, rank }: { candidate: Candidate; rank: number }) {
  const [expanded, setExpanded] = useState(false);
  const text = candidate.text ?? "";
  const long = text.length > PREVIEW_CHARS;
  const shown = expanded || !long ? text : `${text.slice(0, PREVIEW_CHARS).trimEnd()}…`;

  return (
    <li className="rounded-lg border border-ink-200 p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-ink-700">
          <span className="mr-2 font-mono text-xs text-ink-400">#{rank}</span>
          {candidate.provider_name || "Unknown provider"}
          {candidate.bot_name && <span className="font-normal text-ink-500"> · {candidate.bot_name}</span>}
        </p>
        <p className="font-mono text-sm text-ink-700" title="Overall score for this candidate">
          {formatScore(candidate.total_score)}
        </p>
      </div>
      <div className="mb-3 grid grid-cols-3 gap-3">
        {SUB_SCORES.map((s) => (
          <ScoreBar key={s.key} label={s.label} hint={s.hint} value={candidate[s.key]} />
        ))}
      </div>
      {text ? (
        <>
          {/* Plain text on purpose: model output is untrusted, and this is a
              raw view of what each model said, not the rendered answer. */}
          <p className="whitespace-pre-wrap break-words text-sm text-ink-500">{shown}</p>
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 text-xs font-medium text-ink-700 hover:underline"
            >
              {expanded ? "Show less" : "Show full answer"}
            </button>
          )}
        </>
      ) : (
        <p className="text-sm text-ink-400">No text returned.</p>
      )}
    </li>
  );
}

export default function ConsensusPanel({ candidates, failures, routing }: Props) {
  const [open, setOpen] = useState(false);
  const summary = summarizeConsensus(candidates, failures);

  if (summary.answered === 0 && summary.failed === 0) return null;

  const panelId = "consensus-panel";
  return (
    <div className="mt-6 rounded-lg border border-ink-200">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span>
          <span className="block text-sm font-medium text-ink-700">See all model answers</span>
          <span className="block text-xs text-ink-500">
            {summary.headline}
            {summary.scoreRange && summary.answered > 1 && (
              <>
                {" "}
                · scores {formatScore(summary.scoreRange.min)}–{formatScore(summary.scoreRange.max)}
              </>
            )}
            {summary.wordingOverlap != null && summary.answered > 1 && (
              <>
                {" "}
                · wording overlap {formatScore(summary.wordingOverlap)}
              </>
            )}
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-ink-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div id={panelId} className="space-y-4 border-t border-ink-200 p-4">
          {routing && (routing.category || routing.mode) && (
            <p className="font-mono text-xs text-ink-500">
              {routing.mode && <>mode: {routing.mode}</>}
              {routing.mode && routing.category && " · "}
              {routing.category && <>category: {routing.category}</>}
            </p>
          )}

          {summary.failed > 0 && (
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">
                  {summary.failed} {summary.failed === 1 ? "model" : "models"} didn&apos;t answer, so this is a partial
                  ensemble.
                </p>
                <ul className="mt-1 list-disc pl-4">
                  {failures.map((f, i) => (
                    <li key={i}>{describeFailure(f)}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <ol className="space-y-3">
            {candidates.map((c, i) => (
              <CandidateCard key={`${c.provider_name}-${c.bot_name}-${i}`} candidate={c} rank={i + 1} />
            ))}
          </ol>

          <p className="text-xs text-ink-400">
            Scores compare these candidates on source support, bias and clarity. They show how each answer was ranked,
            not whether the models agreed or whether an answer is correct.
          </p>
        </div>
      )}
    </div>
  );
}

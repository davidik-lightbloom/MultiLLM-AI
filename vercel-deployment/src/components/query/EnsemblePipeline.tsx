"use client";

import { useState } from "react";

// Everything here describes what the pipeline does (see api/query-ensemble/
// ai_client.py). The only invented content is the sample output in the last
// tab, and that tab says so.

const STEPS = [
  {
    id: "prepare",
    tag: "01",
    name: "Prepare",
    summary: "Classify, redact, trim.",
  },
  {
    id: "fanout",
    tag: "02",
    name: "Fan out",
    summary: "Parallel calls, one persona each.",
  },
  {
    id: "merge",
    tag: "03",
    name: "Merge",
    summary: "One answer, disagreements kept.",
  },
] as const;

type StepId = (typeof STEPS)[number]["id"];

const PERSONAS = [
  { name: "Factual Analyst", task: "States what is established and flags what is only plausible." },
  { name: "Skeptical Reviewer", task: "Asks what evidence each claim rests on." },
  { name: "Neutral Teacher", task: "Explains for non-experts and defines terms on first use." },
  { name: "Risk Auditor", task: "Puts downsides and edge cases before benefits." },
  { name: "Counter-Bias Bot", task: "States opposing views in their strongest form." },
];

const PREPARE_ITEMS = [
  ["Route", "The prompt is classified (math, code, general, …) and sent to the providers that suit it."],
  ["Redact", "API keys, emails and similar identifiers are masked before any provider sees the prompt."],
  ["Trim", "Retrieved sources and history are cut to a per-mode token budget, once, for every parallel call."],
];

export default function EnsemblePipeline() {
  const [active, setActive] = useState<StepId>("fanout");

  return (
    <div>
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="eyebrow mb-3">How it works</p>
        <h2 className="text-3xl font-semibold tracking-tight text-ink-700">Disagreement is the product.</h2>
        <p className="mt-3 text-ink-500">
          Every model gets a different job, so the answers differ where it matters. The merge step keeps what they
          agree on and tells you where they don&apos;t.
        </p>
      </div>

      <div className="surface overflow-hidden shadow-card">
        <div role="tablist" aria-label="Pipeline stages" className="grid grid-cols-3 border-b border-ink-200">
          {STEPS.map((step) => {
            const selected = active === step.id;
            return (
              <button
                key={step.id}
                role="tab"
                id={`tab-${step.id}`}
                aria-selected={selected}
                aria-controls={`panel-${step.id}`}
                type="button"
                onClick={() => setActive(step.id)}
                className={`relative px-4 py-4 text-left transition-colors sm:px-5 ${
                  selected ? "bg-ink-50" : "hover:bg-ink-50/60"
                }`}
              >
                <span className="font-mono text-xs text-ink-400">{step.tag}</span>
                <span className={`mt-1 block text-sm font-semibold ${selected ? "text-ink-700" : "text-ink-500"}`}>
                  {step.name}
                </span>
                <span className="mt-0.5 hidden text-xs text-ink-500 sm:block">{step.summary}</span>
                {selected && (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-accent-500 to-[rgb(var(--wash-2))]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-8">
          {active === "prepare" && (
            <div role="tabpanel" id="panel-prepare" aria-labelledby="tab-prepare">
              <dl className="grid gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200 md:grid-cols-3">
                {PREPARE_ITEMS.map(([title, body]) => (
                  <div key={title} className="bg-white p-4">
                    <dt className="font-mono text-xs uppercase tracking-wider text-ink-500">{title}</dt>
                    <dd className="mt-2 text-sm text-ink-600">{body}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {active === "fanout" && (
            <div role="tabpanel" id="panel-fanout" aria-labelledby="tab-fanout">
              <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200">
                {PERSONAS.map((p) => (
                  <li key={p.name} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[11rem_1fr] sm:gap-4">
                    <span className="font-medium text-ink-700">{p.name}</span>
                    <span className="text-ink-500">{p.task}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-500">
                Fast mode runs a few of these; Deep mode runs more. If a provider fails or times out, the rest keep
                going.
              </p>
            </div>
          )}

          {active === "merge" && (
            <div role="tabpanel" id="panel-merge" aria-labelledby="tab-merge">
              <div className="rounded-lg border border-dashed border-ink-300 p-4 sm:p-5">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  Example output · illustrative, not a real query
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-ink-500">Agreed</p>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink-700">
                      <li className="flex gap-2">
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                        The core claim, as every model stated it.
                      </li>
                      <li className="flex gap-2">
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                        A supporting detail that two of them cited.
                      </li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-ink-500">Disputed</p>
                    <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
                      <p className="font-medium text-amber-800">A point the models split on</p>
                      <p className="mt-1 text-xs text-amber-800">
                        Skeptical Reviewer: not supported by the sources. Counter-Bias Bot: holds under the strongest
                        opposing reading.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

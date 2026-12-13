"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

// The ensemble streams stage events, not per-provider progress, so this shows
// exactly what the server has reported and nothing it hasn't.
const STAGES = [
  { id: "querying_models", label: "Query models" },
  { id: "scoring_candidates", label: "Score candidates" },
  { id: "synthesizing", label: "Synthesize" },
  { id: "deep_review", label: "Deep Review" },
] as const;

interface Props {
  /** The latest `status` stage received from the stream, or null before the first. */
  stage: string | null;
}

export default function StageProgress({ stage }: Props) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => setElapsed(performance.now() - start), 100);
    return () => clearInterval(id);
  }, []);

  // Deep Review only runs for some queries, so its step appears once the
  // server reports it instead of sitting there forever on ordinary queries.
  const stages = STAGES.filter((s) => s.id !== "deep_review" || stage === "deep_review");
  const activeIndex = Math.max(0, stages.findIndex((s) => s.id === stage));

  return (
    <div className="mb-4" role="status" aria-live="polite">
      <ol className="flex items-center gap-2 font-mono text-xs">
        {stages.map((s, i) => {
          const done = i < activeIndex;
          const active = i === activeIndex;
          return (
            <li key={s.id} className="flex flex-1 flex-col gap-2">
              <div className="lane-track" aria-hidden>
                {active && <span className="animate-lane-sweep" />}
                {done && <span className="!w-full !animate-none bg-ink-700" />}
              </div>
              <span
                className={`flex items-center gap-1.5 ${active ? "text-ink-700" : done ? "text-ink-500" : "text-ink-400"}`}
              >
                {done && <Check className="h-3 w-3" />}
                {s.label}
              </span>
            </li>
          );
        })}
        <li className="pb-5 pl-2 text-ink-400">{(elapsed / 1000).toFixed(1)}s</li>
      </ol>
    </div>
  );
}

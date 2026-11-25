import type { EnsembleAnalysis } from "@/lib/ensembleAnalysis";

// Plain text on purpose: every string here is model output.
export default function AgreementPanel({ analysis }: { analysis: EnsembleAnalysis }) {
  const { agreed, disputed } = analysis;
  const total = agreed.length + disputed.length;

  return (
    <section aria-label="Where the models agreed and disagreed" className="mt-6 rounded-lg border border-ink-200">
      <header className="flex items-baseline justify-between gap-3 border-b border-ink-200 px-4 py-3">
        <h3 className="text-sm font-medium text-ink-700">Where the models agreed</h3>
        <p className="font-mono text-xs text-ink-500">
          {agreed.length} of {total} {total === 1 ? "point" : "points"}
        </p>
      </header>

      <div className="grid gap-px bg-ink-200 md:grid-cols-2">
        <div className="bg-white p-4">
          <p className="mb-2 text-xs font-medium text-ink-500">Agreed</p>
          {agreed.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-ink-700">
              {agreed.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-400">Nothing all of them said.</p>
          )}
        </div>

        <div className="bg-white p-4">
          <p className="mb-2 text-xs font-medium text-ink-500">Disputed</p>
          {disputed.length > 0 ? (
            <ul className="space-y-3">
              {disputed.map((d, i) => (
                <li key={i} className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
                  <p className="font-medium text-amber-800">{d.point}</p>
                  {d.positions.length > 0 && (
                    <ul className="mt-1.5 space-y-1 text-xs text-amber-800">
                      {d.positions.map((p, j) => (
                        <li key={j}>
                          <span className="font-medium">{p.bot}:</span> {p.stance}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-400">No conflicts reported.</p>
          )}
        </div>
      </div>
    </section>
  );
}

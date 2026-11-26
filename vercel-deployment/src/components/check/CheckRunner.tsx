"use client";

import { useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import CheckReportView from "@/components/check/CheckReportView";
import { CHECK_LIMITS, parseCheckReport, validateCheckInput, type CheckReport } from "@/lib/check";

interface SourceBox {
  key: number;
  label: string;
  text: string;
}

const FIELD = "w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm text-ink-700 placeholder:text-ink-400";

export default function CheckRunner() {
  const { user, refreshUser } = useAuth();
  const [draft, setDraft] = useState("");
  const [sources, setSources] = useState<SourceBox[]>([]);
  const [nextKey, setNextKey] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<CheckReport | null>(null);

  const addSource = () => {
    if (sources.length >= CHECK_LIMITS.sources) return;
    setSources((prev) => [...prev, { key: nextKey, label: "", text: "" }]);
    setNextKey((k) => k + 1);
  };
  const editSource = (key: number, patch: Partial<SourceBox>) =>
    setSources((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  const filled = sources.filter((s) => s.text.trim());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const body = { draft, sources: filled.map((s) => ({ label: s.label, text: s.text })) };
    const checked = validateCheckInput(body);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    setReport(null);
    setLoading(true);

    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `The request failed (${res.status}).`);
      const parsed = parseCheckReport(data);
      if (!parsed) throw new Error("The check came back in an unexpected form. Please try again.");
      setReport(parsed);
      // The check spent a credit; refresh the header's credits meter.
      if (user) void refreshUser().catch(() => {});
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <form onSubmit={submit} noValidate className="surface space-y-5 p-5 sm:p-6">
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor="check-draft" className="text-sm font-medium text-ink-700">
              Draft to check
            </label>
            <span className="font-mono text-xs text-ink-400">
              {draft.length.toLocaleString("en-US")} / {CHECK_LIMITS.draftChars.toLocaleString("en-US")}
            </span>
          </div>
          <textarea
            id="check-draft"
            rows={9}
            value={draft}
            disabled={loading}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Paste an AI answer or a draft here. Citation markers like [1] are matched to the sources below."
            className={FIELD}
          />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-ink-700">
            Sources <span className="font-normal text-ink-400">(optional, but this is what makes the check strong)</span>
          </legend>
          <p className="text-xs text-ink-500">
            Paste the passages the draft should be based on. A claim only counts as supported when a model can point to
            a passage that appears word for word in what you paste. Number them in order: the first box is [1].
          </p>
          {sources.map((s, i) => (
            <div key={s.key} className="rounded-lg border border-ink-200 p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="font-mono text-xs text-ink-500">[{i + 1}]</span>
                <input
                  aria-label={`Name of source ${i + 1}`}
                  value={s.label}
                  disabled={loading}
                  maxLength={CHECK_LIMITS.labelChars}
                  onChange={(e) => editSource(s.key, { label: e.target.value })}
                  placeholder="Name (optional), e.g. Client brief"
                  className={`${FIELD} py-1.5`}
                />
                <button
                  type="button"
                  aria-label={`Remove source ${i + 1}`}
                  disabled={loading}
                  onClick={() => setSources((prev) => prev.filter((x) => x.key !== s.key))}
                  className="rounded p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                aria-label={`Text of source ${i + 1}`}
                rows={5}
                value={s.text}
                disabled={loading}
                onChange={(e) => editSource(s.key, { text: e.target.value })}
                placeholder="Paste the source text"
                className={FIELD}
              />
              <p className="mt-1 text-right font-mono text-xs text-ink-400">
                {s.text.length.toLocaleString("en-US")} / {CHECK_LIMITS.sourceChars.toLocaleString("en-US")}
              </p>
            </div>
          ))}
          {sources.length < CHECK_LIMITS.sources && (
            <button type="button" onClick={addSource} disabled={loading} className="btn-secondary">
              <Plus className="h-4 w-4" />
              Add a source
            </button>
          )}
        </fieldset>

        <p className="text-xs text-ink-500">
          Nothing you paste here is saved. The text is sent to the checking models (with emails, keys and card numbers
          masked first) and discarded.
        </p>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "Checking…" : "Check this draft"}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
        {loading && (
          <p aria-live="polite" className="font-mono text-sm text-ink-500">
            Pulling out the claims, then checking each one. This usually takes 10 to 30 seconds.
          </p>
        )}
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {report && <CheckReportView report={report} />}
    </div>
  );
}

"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, Copy } from "lucide-react";
import { toast } from "react-hot-toast";
import ConsensusPanel from "@/components/query/ConsensusPanel";
import { useAuth } from "@/components/auth/AuthProvider";
import { consumeEnsembleStream } from "@/lib/consumeSseStream";
import type { Candidate, ProviderFailure } from "@/lib/consensus";
import { getTool, validateValues } from "@/lib/tools";

interface Result {
  answer: string;
  candidates: Candidate[];
  failures: ProviderFailure[];
  routing: { category?: string; mode?: string } | null;
}

const STAGE_LABELS: Record<string, string> = {
  querying_models: "Asking several models…",
  scoring_candidates: "Scoring their answers…",
  synthesizing: "Writing the final answer…",
  deep_review: "Cross-checking…",
};

export default function ToolRunner({ slug }: { slug: string }) {
  const tool = getTool(slug);
  const { user, refreshUser } = useAuth();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries((tool?.fields ?? []).map((f) => [f.id, f.kind === "select" ? f.options?.[0] ?? "" : ""]))
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  const [partial, setPartial] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  if (!tool) return null;

  const set = (id: string, value: string) => {
    setValues((prev) => ({ ...prev, [id]: value }));
    // Clear a field's error as soon as the user edits it.
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const { [id]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const checked = validateValues(tool, values);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    setFailure(null);
    setResult(null);
    setPartial("");
    setStage("querying_models");
    setLoading(true);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: tool.build(checked.values), mode: "fast", stream: true }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || `The request failed (${res.status}).`);
      }
      const done = await consumeEnsembleStream(res.body, {
        onStage: setStage,
        onToken: (chunk) => setPartial((prev) => prev + chunk),
        onRedacted: setPartial,
      });
      if (!done) throw new Error("The answer ended before it was complete. Please try again.");
      setResult({
        answer: done.answer,
        candidates: Array.isArray(done.candidates) ? done.candidates : [],
        failures: Array.isArray(done.provider_failures) ? done.provider_failures : [],
        routing: done.routing ?? null,
      });
      // The query spent a credit; refresh the header's credits meter.
      if (user) void refreshUser().catch(() => {});
    } catch (err) {
      setFailure((err as Error).message);
    } finally {
      setLoading(false);
      setStage(null);
    }
  };

  const copyAnswer = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.answer);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy to the clipboard");
    }
  };

  return (
    <div>
      <form onSubmit={submit} noValidate className="surface space-y-5 p-5 sm:p-6">
        {tool.fields.map((field) => {
          const id = `tool-${field.id}`;
          const error = errors[field.id];
          const describedBy = [field.hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
          const common = {
            id,
            value: values[field.id] ?? "",
            disabled: loading,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": describedBy || undefined,
            className: `w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-ink-700 placeholder:text-ink-400 ${
              error ? "border-red-400" : "border-ink-200"
            }`,
          };
          return (
            <div key={field.id}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-sm font-medium text-ink-700">
                  {field.label}
                  {!field.required && <span className="ml-1 font-normal text-ink-400">(optional)</span>}
                </label>
                {field.kind === "textarea" && (
                  <span className="font-mono text-xs text-ink-400">
                    {(values[field.id] ?? "").length.toLocaleString("en-US")} / {field.maxLength.toLocaleString("en-US")}
                  </span>
                )}
              </div>
              {field.kind === "textarea" ? (
                <textarea
                  {...common}
                  rows={field.rows ?? 5}
                  placeholder={field.placeholder}
                  onChange={(e) => set(field.id, e.target.value)}
                />
              ) : field.kind === "select" ? (
                <select {...common} onChange={(e) => set(field.id, e.target.value)}>
                  {field.options?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...common}
                  type="text"
                  placeholder={field.placeholder}
                  onChange={(e) => set(field.id, e.target.value)}
                />
              )}
              {field.hint && (
                <p id={`${id}-hint`} className="mt-1 text-xs text-ink-500">
                  {field.hint}
                </p>
              )}
              {error && (
                <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
                  {error}
                </p>
              )}
            </div>
          );
        })}

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "Working…" : tool.submitLabel}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      {failure && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {failure}
        </p>
      )}

      {loading && (
        <div className="surface mt-6 p-5 sm:p-6" aria-live="polite">
          <p className="font-mono text-sm text-ink-500">{stage ? STAGE_LABELS[stage] ?? "Working…" : "Working…"}</p>
          {partial && (
            <div className="prose prose-neutral mt-3 max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{partial}</ReactMarkdown>
            </div>
          )}
        </div>
      )}

      {result && !loading && (
        <section className="surface mt-6 p-5 sm:p-6" aria-label="Result">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight text-ink-700">Result</h2>
            <button type="button" onClick={copyAnswer} className="btn-secondary px-3 py-1.5">
              <Copy className="h-4 w-4" />
              Copy
            </button>
          </div>
          <div className="prose prose-neutral max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.answer}</ReactMarkdown>
          </div>
          <ConsensusPanel candidates={result.candidates} failures={result.failures} routing={result.routing} />
          <p className="mt-5 text-xs text-ink-500">{tool.caveat}</p>
        </section>
      )}
    </div>
  );
}

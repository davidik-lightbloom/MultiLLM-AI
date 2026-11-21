"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Brain, CheckCircle2, Layers, Lock, Sparkles, Target } from "lucide-react";
import { toast } from "react-hot-toast";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { SustainabilityMetrics } from "@/types/multi-llm";
import ConsensusPanel from "@/components/query/ConsensusPanel";
import CopyAsMenu from "@/components/query/CopyAsMenu";
import type { Candidate, ProviderFailure } from "@/lib/consensus";
import { useAuth } from "@/components/auth/AuthProvider";
import { consumeEnsembleStream } from "@/lib/consumeSseStream";
import { estimateQueryCost, formatCostEstimate } from "@/lib/costEstimator";
import { parseAvailableProviderFamilies } from "@/lib/promptRouting";
import type { ProviderFamily } from "@/lib/providerPricing";

const quickPrompts = [
  "Explain quantum computing in simple terms",
  "What are the risks of relying on a single AI model?",
  "How can I reduce my carbon footprint?",
];

// The local-only trained model is a tiny 6-layer transformer trained only on
// Q&A about MultiLLM's own internals (see train/data/corpus.json) -- it has
// no general-knowledge training data, so the prompts above produce incoherent
// output when local-only mode is on. These are real corpus questions (each
// appears ~20x with consistent, on-topic answers) so local-only mode's quick
// prompts actually showcase what this model can do well.
const LOCAL_ONLY_QUICK_PROMPTS = [
  "How does the ensemble handle conflicting answers from different models?",
  "What happens to private information in prompts and replies?",
  "What are the limits of the tiny local models?",
];

// Feature 2: human-readable labels for the pipeline stages streamed back
// before synthesis tokens start arriving -- the parallel bot/scoring phases
// aren't themselves token-streamed, so this is what fills that wait.
const STAGE_LABELS: Record<string, string> = {
  querying_models: "Querying models...",
  scoring_candidates: "Scoring candidates...",
  synthesizing: "Synthesizing...",
  deep_review: "Cross-checking confidence...",
};

const LOCAL_ONLY_STORAGE_KEY = "multillm_local_only_mode";

export default function HomePage() {
  const { user, updatePreferences, refreshUser } = useAuth();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<
    | null
    | {
        answer: string;
        metrics: SustainabilityMetrics;
        deep_review_confidence?: number | null;
        refined_prompt?: string | null;
        token_savings?: { tokens_saved_pct?: number } | null;
        // Per-model answers and any failures, straight from the stream's
        // final `done` event, for the "see all model answers" panel.
        candidates: Candidate[];
        provider_failures: ProviderFailure[];
        routing: { category?: string; mode?: string } | null;
        // What produced this result, so "Copy as code" reproduces it exactly
        // even if the visitor has since changed the inputs above.
        request: { prompt: string; mode: "fast" | "deep"; localOnly: boolean };
      }
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [deepReview, setDeepReview] = useState(false);
  // Feature 2 (streaming synthesis): status text for the parallel-bot/scoring
  // stages (which aren't themselves streamed -- there's nothing to show
  // token-by-token until synthesis starts) plus the synthesis answer's text
  // as it arrives, so the user isn't staring at a blank screen the whole
  // pipeline.
  const [streamStage, setStreamStage] = useState<string | null>(null);
  const [streamingAnswer, setStreamingAnswer] = useState("");
  // Feature 4 (local-only mode): forces the whole pipeline onto the local
  // TinyGPT models, zero remote calls. Initialized from the user's saved
  // preference (or localStorage for an anonymous visitor) below.
  const [localOnly, setLocalOnly] = useState(false);
  // Phase 1 of the adaptive-hierarchy roadmap: Fast vs Deep mode. "Deep"
  // today just means a bigger ensemble (and, on a paid plan, Deep Review
  // riding along automatically) -- see route.ts's `mode` handling. No
  // localStorage fallback for anonymous visitors (unlike local_only):
  // without a saved plan, "deep" can't unlock anything beyond the ungated
  // bot_count bump, so persisting an anonymous choice isn't worth the
  // complexity.
  const [mode, setMode] = useState<"fast" | "deep">("fast");
  // Feature 3 (cost estimator): which provider families are actually
  // available to this caller, fetched once so the estimate can narrow to
  // real options instead of assuming every provider is configured.
  const [availableProviders, setAvailableProviders] = useState<ProviderFamily[] | null>(null);

  const plan = user?.profile?.plan || "free";
  const deepReviewAvailable = plan === "pro" || plan === "enterprise";

  const queryClient = useQueryClient();

  const costEstimate = useMemo(
    () => estimateQueryCost(query, availableProviders, localOnly),
    [query, availableProviders, localOnly]
  );
  const costLabel = formatCostEstimate(costEstimate);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/query");
        const json = await res.json();
        setAvailableProviders(parseAvailableProviderFamilies(json.models || []));
      } catch {
        setAvailableProviders(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setProjects([]);
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/client-projects");
        const json = await res.json();
        setProjects(json.projects || []);
      } catch {
        setProjects([]);
      }
    })();
  }, [user?.id]);

  // Feature 4: local-only mode is a per-user preference -- persisted on the
  // profile row for a logged-in user (works in both demo and real Supabase
  // mode, since useAuth().updatePreferences already handles both -- and
  // resolves a team member's write to their team owner's shared tenant
  // settings), or localStorage for an anonymous visitor who has no profile
  // row at all.
  useEffect(() => {
    if (user) {
      setLocalOnly(Boolean(user.profile?.local_only_mode));
      setMode(user.profile?.default_mode === "deep" ? "deep" : "fast");
      return;
    }
    if (typeof window !== "undefined") {
      setLocalOnly(window.localStorage.getItem(LOCAL_ONLY_STORAGE_KEY) === "1");
    }
  }, [user]);

  const handleLocalOnlyToggle = async (checked: boolean) => {
    setLocalOnly(checked);
    if (user) {
      try {
        await updatePreferences({ local_only_mode: checked });
      } catch {
        toast.error("Couldn't save local-only mode preference");
      }
    } else if (typeof window !== "undefined") {
      window.localStorage.setItem(LOCAL_ONLY_STORAGE_KEY, checked ? "1" : "0");
    }
  };

  const handleModeChange = async (next: "fast" | "deep") => {
    setMode(next);
    if (user) {
      try {
        await updatePreferences({ default_mode: next });
      } catch {
        toast.error("Couldn't save mode preference");
      }
    }
  };

  const runQuery = async (text: string) => {
    if (!text.trim()) return;
    setQuery(text);
    setIsLoading(true);
    setResult(null);
    setStreamingAnswer("");
    setStreamStage("querying_models");
    const toastId = toast.loading(STAGE_LABELS.querying_models);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          project_id: selectedProjectId || undefined,
          deep_review: deepReviewAvailable && deepReview,
          local_only: localOnly,
          mode,
          stream: true,
        }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || `Ensemble query failed (${res.status})`);
      }

      const finalPayload = await consumeEnsembleStream(res.body, {
        onStage: (stage) => {
          setStreamStage(stage);
          toast.loading(STAGE_LABELS[stage] || "Running ensemble...", { id: toastId });
        },
        onToken: (chunk) => setStreamingAnswer((prev) => prev + chunk),
        onRedacted: (text) => setStreamingAnswer(text),
      });
      if (!finalPayload) {
        throw new Error("Ensemble stream ended without a result");
      }

      toast.success("Ensemble complete!", { id: toastId });
      setResult({
        answer: finalPayload.answer,
        metrics: {
          accuracy: finalPayload.metrics?.top_score || 0,
          latency_s: (finalPayload.metrics?.latency_ms || 0) / 1000,
          carbon_saved_g: finalPayload.metrics?.carbon_saved_g || 0,
          emissions_g: finalPayload.metrics?.emissions_g || 0,
        },
        deep_review_confidence: finalPayload.confidence_score,
        refined_prompt: finalPayload.refined_prompt,
        token_savings: finalPayload.token_savings,
        candidates: Array.isArray(finalPayload.candidates) ? finalPayload.candidates : [],
        provider_failures: Array.isArray(finalPayload.provider_failures) ? finalPayload.provider_failures : [],
        routing: finalPayload.routing ?? null,
        request: { prompt: text, mode, localOnly },
      });

      queryClient.invalidateQueries({ queryKey: ['user-stats'] });
      // A query spends a credit; re-read the profile so the header's credits
      // meter shows the new balance instead of the one from sign-in.
      if (user) void refreshUser().catch(() => {});

    } catch (error) {
      toast.error(`Query failed: ${(error as Error).message}`, { id: toastId });
      setResult(null);
    } finally {
      setIsLoading(false);
      setStreamStage(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runQuery(query);
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink-200">
        <div aria-hidden className="bg-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          {/* initial={false}: render the final state on the server. An
              opacity-0 initial state leaves the headline invisible until
              JavaScript hydrates, which delays first paint and shows nothing
              at all to a client that never runs the script. */}
          <motion.div initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-3 py-1 text-xs text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-700"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Streaming API and docs are live
              <ArrowRight className="h-3 w-3" />
            </Link>
            <h1 className="mt-6 text-balance text-5xl font-semibold tracking-tighter text-ink-700 sm:text-6xl">
              One answer from several models.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-balance text-lg text-ink-500">
              MultiLLM sends your prompt to multiple LLMs at once, scores every candidate, and returns one cited
              answer. If a provider fails, the rest keep going.
            </p>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-xs text-ink-400">
              <span className="uppercase tracking-wider">Ensembles across</span>
              {["OpenAI", "Gemini", "Mistral", "Groq"].map((provider) => (
                <span key={provider} className="text-ink-500">
                  {provider}
                </span>
              ))}
            </p>
          </motion.div>

          {/* Query input */}
          <motion.div
            id="try-it"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="mt-10 scroll-mt-24"
          >
            <div className="surface text-left shadow-sm">
              <form onSubmit={handleSubmit} className="flex items-center gap-2 p-2">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    localOnly
                      ? "Ask about MultiLLM itself... (e.g., 'How are provider keys managed?')"
                      : "Ask anything... (e.g., 'Explain quantum computing')"
                  }
                  aria-label="Your prompt"
                  className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-3 text-base text-ink-700 placeholder:text-ink-400 focus-visible:ring-0 focus-visible:ring-offset-0"
                  disabled={isLoading}
                />
                <button type="submit" disabled={isLoading || !query.trim()} className="btn-primary shrink-0 py-2.5">
                  {isLoading ? "Running..." : "Ask"}
                  {!isLoading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-ink-200 px-4 py-3 text-sm">
                {/* Phase 1 of the adaptive-hierarchy roadmap: a Fast/Deep mode
                    switch, distinct from the per-query "Deep Review" checkbox
                    below -- Deep mode broadens the ensemble itself (and, on a
                    paid plan, brings Deep Review along automatically); Deep
                    Review alone just adds one extra confidence-scoring call on
                    top of whichever mode is picked. */}
                <div role="group" aria-label="Mode" className="inline-flex rounded-lg border border-ink-200 p-0.5">
                  {(["fast", "deep"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => handleModeChange(option)}
                      disabled={isLoading}
                      aria-pressed={mode === option}
                      title={option === "fast" ? "Smaller ensemble, quicker answer" : "Larger ensemble, more thorough"}
                      className={`rounded-md px-3 py-1 text-sm capitalize transition-colors ${
                        mode === option ? "bg-ink-700 text-white" : "text-ink-500 hover:text-ink-700"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>

                {/* Feature 4: local-only mode -- available to anyone, not just
                    logged-in users (an anonymous visitor's choice is kept in
                    localStorage; see handleLocalOnlyToggle). */}
                <label className="flex items-center gap-2 text-ink-500">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-ink-300 accent-ink-700"
                    checked={localOnly}
                    onChange={(e) => handleLocalOnlyToggle(e.target.checked)}
                    disabled={isLoading}
                  />
                  Local-only mode
                </label>

                {projects.length > 0 && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="project-select" className="text-ink-500">
                      Project
                    </label>
                    <select
                      id="project-select"
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="rounded-lg border border-ink-200 bg-white px-2 py-1 text-sm text-ink-700"
                      disabled={isLoading}
                    >
                      <option value="">None</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {user && (
                  <div className="flex items-center gap-2">
                    <label
                      className={`flex items-center gap-2 ${deepReviewAvailable ? "text-ink-500" : "text-ink-400"}`}
                      title="Cross-check with an extra model call for a confidence score"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-ink-300 accent-ink-700"
                        checked={deepReviewAvailable && deepReview}
                        onChange={(e) => setDeepReview(e.target.checked)}
                        disabled={!deepReviewAvailable || isLoading}
                      />
                      Deep Review
                    </label>
                    {!deepReviewAvailable && (
                      <a href="/dashboard/billing" className="text-xs text-accent-500 hover:underline">
                        Upgrade to enable
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Feature 3: pre-send cost estimate, updates live as the user types */}
            {query.trim() && costLabel && <p className="mt-3 font-mono text-xs text-ink-400">{costLabel}</p>}

            {localOnly && (
              <div className="mt-3 flex flex-col items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  <Lock className="h-3 w-3" />
                  Local mode: no calls to outside AI providers
                </span>
                {/* The trained generator is a tiny 6-layer transformer trained
                    from scratch on ~2,300 examples (see train/data/corpus.json) --
                    it runs with zero API cost and makes no calls to any outside
                    provider, but it runs on MultiLLM's own server (the Python
                    ensemble service), NOT on the visitor's device, so the copy
                    must not claim the data never leaves the device. Its answers
                    are also noticeably rougher than the paid ensemble's. Set
                    expectations rather than let it read as broken. */}
                <p className="max-w-md text-xs text-ink-400">
                  Experimental: a tiny from-scratch model answers on MultiLLM&apos;s own server, so phrasing may be
                  rough. Your prompt is not sent to any outside AI provider in this mode.
                </p>
              </div>
            )}

            {/* Quick prompts -- swapped to in-domain questions under local-only
                mode, since the tiny local model only knows how to answer
                questions about MultiLLM itself (see LOCAL_ONLY_QUICK_PROMPTS). */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {(localOnly ? LOCAL_ONLY_QUICK_PROMPTS : quickPrompts).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => runQuery(prompt)}
                  disabled={isLoading}
                  className="rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-700 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Streaming progress (Feature 2) -- shown while a query is in flight,
          replaced by the final Results Section below once "done" arrives. */}
      <AnimatePresence>
        {isLoading && !result && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-3xl px-4 pt-10 sm:px-6"
          >
            <div className="surface p-6 sm:p-8">
              <div className="mb-4 flex items-center gap-3">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-500 opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent-500" />
                </span>
                <h2 className="font-mono text-sm text-ink-500">
                  {streamStage ? STAGE_LABELS[streamStage] || "Running ensemble..." : "Running ensemble..."}
                </h2>
              </div>
              {streamingAnswer && (
                <div className="prose prose-neutral max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingAnswer}</ReactMarkdown>
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Results Section */}
      <AnimatePresence>
        {result && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-3xl px-4 pt-10 sm:px-6"
          >
            <div className="surface p-6 sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold tracking-tight text-ink-700">Answer</h2>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-ink-200 bg-ink-50 px-2.5 py-0.5 font-mono text-xs text-ink-500">
                    ensemble
                  </span>
                  <CopyAsMenu
                    prompt={result.request.prompt}
                    mode={result.request.mode}
                    localOnly={result.request.localOnly}
                  />
                </div>
              </div>
              <div className="prose prose-neutral mb-6 max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.answer}</ReactMarkdown>
              </div>

              {result.refined_prompt && (
                <p className="mb-6 flex items-center gap-1 text-xs text-ink-500">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your prompt was automatically optimized before sending it to the providers.
                </p>
              )}

              <ConsensusPanel
                candidates={result.candidates}
                failures={result.provider_failures}
                routing={result.routing}
              />

              {/* Compact metrics row - sustainability as small bonus */}
              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200 text-center md:grid-cols-5">
                <div className="bg-white p-3">
                  <dd
                    className="font-mono text-lg text-ink-700"
                    title="The top candidate's score for source support, bias and clarity. It is not a measure of factual correctness."
                  >
                    {(result.metrics.accuracy * 100).toFixed(0)}%
                  </dd>
                  <dt className="text-xs text-ink-500">Top score</dt>
                </div>
                <div className="bg-white p-3">
                  <dd className="font-mono text-lg text-ink-700">{result.metrics.latency_s.toFixed(2)}s</dd>
                  <dt className="text-xs text-ink-500">Latency</dt>
                </div>
                <div className="bg-white p-3">
                  <dd className="font-mono text-lg text-ink-700">{result.metrics.carbon_saved_g.toFixed(2)}g</dd>
                  <dt className="text-xs text-ink-500">CO₂ saved (est.)</dt>
                </div>
                <div className="bg-white p-3">
                  <dd className="font-mono text-lg text-ink-700">{result.metrics.emissions_g.toFixed(4)}g</dd>
                  <dt className="text-xs text-ink-500">Emissions (est.)</dt>
                </div>
                {typeof result.deep_review_confidence === "number" && (
                  <div className="bg-white p-3">
                    <dd className="font-mono text-lg text-ink-700">
                      {(result.deep_review_confidence * 100).toFixed(0)}%
                    </dd>
                    <dt className="text-xs text-ink-500">Deep Review</dt>
                  </div>
                )}
                {typeof result.token_savings?.tokens_saved_pct === "number" && (
                  <div className="bg-white p-3">
                    <dd className="font-mono text-lg text-ink-700">
                      {result.token_savings.tokens_saved_pct.toFixed(0)}%
                    </dd>
                    <dt className="text-xs text-ink-500">Prompt tokens saved</dt>
                  </div>
                )}
              </dl>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="eyebrow mb-3">Why MultiLLM</p>
          <h2 className="text-3xl font-semibold tracking-tight text-ink-700">
            A single model can be wrong and sound sure.
          </h2>
          <p className="mt-3 text-ink-500">
            Running the same prompt through several models, and scoring each answer, makes disagreement visible instead
            of hidden.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Brain,
              title: "Ensemble intelligence",
              description: "Run one prompt across OpenAI, Gemini, Mistral, and local models simultaneously.",
            },
            {
              icon: Target,
              title: "Scored, then merged",
              description:
                "Each candidate is scored on source support, bias and clarity, then merged into one cited answer.",
            },
            {
              icon: Layers,
              title: "Survives provider failures",
              description: "If one provider fails or times out, the ensemble continues with the rest.",
            },
          ].map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="surface p-6"
              >
                <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 bg-ink-50">
                  <Icon className="h-4 w-4 text-ink-700" />
                </span>
                <h3 className="font-semibold tracking-tight text-ink-700">{feature.title}</h3>
                <p className="mt-1.5 text-sm text-ink-500">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-ink-200 bg-ink-50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="eyebrow mb-3">How it works</p>
            <h2 className="text-3xl font-semibold tracking-tight text-ink-700">
              Every candidate, every score.
            </h2>
            <p className="mt-3 text-ink-500">
              Open &quot;See all model answers&quot; under any result to read what each model said and how it was scored.
              The API returns the same data.
            </p>
          </div>

          <ol className="grid gap-4 md:grid-cols-4">
            {[
              { step: "01", title: "Parallel query", desc: "Your prompt is sent to all configured providers at once." },
              { step: "02", title: "Source retrieval", desc: "Relevant documents are retrieved for grounding." },
              {
                step: "03",
                title: "Scoring",
                desc: "Source support, bias and clarity are scored for each candidate.",
              },
              {
                step: "04",
                title: "One answer",
                desc: "A merged, cited answer is returned, with every candidate and score available.",
              },
            ].map((item) => (
              <li key={item.step} className="surface p-5">
                <span className="font-mono text-xs text-ink-400">{item.step}</span>
                <h3 className="mt-2 font-semibold tracking-tight text-ink-700">{item.title}</h3>
                <p className="mt-1 text-sm text-ink-500">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Test Results teaser */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <div className="surface p-8 text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-semibold tracking-tight text-ink-700">Tested, honestly</h2>
          </div>
          <p className="mx-auto mb-5 max-w-xl text-ink-500">
            All unit tests passing, and a from-scratch-trained scoring model with 0.007 avg. error — plus the
            parts that didn&apos;t come out great, unedited.
          </p>
          <Link
            href="/test-results"
            className="inline-flex items-center gap-1 text-sm font-medium text-ink-700 hover:underline"
          >
            See the real numbers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-ink-700 px-6 py-16 text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-white">Stop guessing which model to trust.</h2>
          <p className="mx-auto mt-3 max-w-xl text-ink-300">
            Run every prompt across multiple LLMs and get one scored, cited answer.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#try-it"
              className="btn bg-white text-ink-700 hover:bg-ink-100"
            >
              Try it free
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link href="/docs" className="btn border border-white/20 text-white hover:bg-white/10">
              Read the docs
            </Link>
          </div>
          <p className="mt-5 text-sm text-ink-400">
            Free to try, no account needed. Looking at Pro or Enterprise?{" "}
            <Link href="/pricing" className="text-white underline underline-offset-2">
              See pricing
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}

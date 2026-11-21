// Pure helpers behind the "see all model answers" panel. Kept free of React so
// the numbers it shows are unit-tested.
//
// Deliberately NOT here: any "agreement" or "consensus %" figure. The ensemble
// scores each candidate on source support, bias and clarity -- it does not
// measure whether the models agreed with each other, so presenting a number
// like that would be inventing a metric. What the data does support, and what
// this module summarises, is: how many models answered, who failed, and how
// widely the candidates' scores spread.

export interface Candidate {
  bot_name?: string;
  provider_name?: string;
  model?: string;
  source_score?: number;
  bias_score?: number;
  clarity_score?: number;
  total_score?: number;
  text?: string;
}

export interface ProviderFailure {
  provider_name?: string;
  bot_name?: string;
  reason?: string;
}

export interface ConsensusSummary {
  answered: number;
  failed: number;
  providers: string[];
  /** Lowest and highest candidate total_score, 0..1, or null with no scored candidates. */
  scoreRange: { min: number; max: number } | null;
  /** One plain sentence, e.g. "4 answers from 2 providers · 1 failed". */
  headline: string;
}

const isScore = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

export function summarizeConsensus(
  candidates: Candidate[] | null | undefined,
  failures: ProviderFailure[] | null | undefined
): ConsensusSummary {
  const list = Array.isArray(candidates) ? candidates : [];
  const failed = Array.isArray(failures) ? failures.length : 0;

  const providers = Array.from(
    new Set(list.map((c) => c.provider_name).filter((p): p is string => typeof p === "string" && p.length > 0))
  ).sort();

  const scores = list.map((c) => c.total_score).filter(isScore);
  const scoreRange = scores.length ? { min: Math.min(...scores), max: Math.max(...scores) } : null;

  const noun = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  let headline = `${noun(list.length, "answer")} from ${noun(providers.length, "provider")}`;
  if (failed > 0) headline += ` · ${failed} failed`;

  return { answered: list.length, failed, providers, scoreRange, headline };
}

/** "62%" for 0.62; clamps to 0..100 so a stray value can't render "130%". */
export function formatScore(score: number | undefined): string {
  if (!isScore(score)) return "–";
  return `${Math.round(Math.min(1, Math.max(0, score)) * 100)}%`;
}

const FAILURE_LABELS: Record<string, string> = {
  timeout: "timed out",
  rate_limited: "rate limited",
  error: "returned an error",
};

/** Human wording for a provider_failures reason; unknown reasons pass through. */
export function describeFailure(failure: ProviderFailure): string {
  const who = failure.provider_name || failure.bot_name || "A provider";
  const why = failure.reason ? FAILURE_LABELS[failure.reason] ?? failure.reason : "failed";
  return `${who} ${why}`;
}

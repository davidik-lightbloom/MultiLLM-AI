// Feature 3: pre-send cost estimate. Entirely client-computable (no network
// call per keystroke) -- the one network call it depends on
// (GET /api/query's available-models list) is fetched once per page load by
// the caller, not per estimate.
import { PROVIDER_PRICING, type ProviderFamily } from "./providerPricing";
import { classifyPromptClient, DEFAULT_BOT_COUNT, DEEP_BOT_COUNT } from "./promptRouting";

const CHARS_PER_TOKEN = 4;

// Rough assumed response length per bot call used only for this estimate --
// this is a ballpark shown before sending, not a precise bill. The real
// per-query token accounting happens server-side (token_optimizer.py).
const ASSUMED_RESPONSE_TOKENS = 300;

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));
}

export interface CostEstimate {
  totalUsd: number;
  /** Distinct providers this query would touch. */
  providerCount: number;
  /** Billable bot calls -- what actually drives cost. See estimateQueryCost. */
  callCount: number;
  category: string;
  perProvider: { label: string; usd: number }[];
  localOnly: boolean;
}

/**
 * Estimates what a query would cost before sending it.
 *
 * Bills per *bot call*, not per provider. prompt_router.py fans out to
 * `max(1, min(bot_count, rule.max_bots))` bots for a routed category, cycling
 * them over that category's provider priority list -- so a category with 4
 * eligible providers and max_bots=3 makes 3 calls, not 4. Billing per provider
 * (what this did previously) systematically overestimated every capped
 * category. An unclassified "general" prompt has no server-side rule, so it
 * fans out to the full bot_count instead of a cap.
 */
export function estimateQueryCost(
  prompt: string,
  availableProviders: ProviderFamily[] | null,
  localOnly: boolean,
  mode: "fast" | "deep" = "fast"
): CostEstimate {
  if (localOnly) {
    // Mirrors main.py's `if request.local_only: bot_count = min(bot_count, 2)`
    // -- but every one of those bots is the same free local model, so the
    // cost stays 0 regardless of how many run.
    return {
      totalUsd: 0,
      providerCount: 1,
      callCount: 1,
      category: "local",
      perProvider: [{ label: PROVIDER_PRICING.local.label, usd: 0 }],
      localOnly: true,
    };
  }

  const promptTokens = estimateTokens(prompt);
  const { category, providers: recommended, maxBots } = classifyPromptClient(prompt);
  const pool = availableProviders && availableProviders.length ? availableProviders : (["openai", "gemini", "mistral", "groq"] as ProviderFamily[]);
  const chosen = recommended.filter((p) => pool.includes(p));
  const providers = chosen.length ? chosen : pool;

  const botCount = mode === "deep" ? DEEP_BOT_COUNT : DEFAULT_BOT_COUNT;
  const callCount = Math.max(1, maxBots === null ? botCount : Math.min(botCount, maxBots));

  // Round-robin the calls over the providers in priority order, the same way
  // _cycle_personas hands bots out -- with fewer providers than calls, a
  // provider is simply billed more than once.
  const callsPerProvider = new Map<ProviderFamily, number>();
  for (let i = 0; i < callCount; i++) {
    const key = providers[i % providers.length];
    callsPerProvider.set(key, (callsPerProvider.get(key) ?? 0) + 1);
  }

  const tokens = promptTokens + ASSUMED_RESPONSE_TOKENS;
  const perProvider = [...callsPerProvider.entries()].map(([key, calls]) => {
    const entry = PROVIDER_PRICING[key];
    return { label: entry.label, usd: calls * (tokens / 1000) * entry.blendedPer1kUsd };
  });
  const totalUsd = perProvider.reduce((sum, p) => sum + p.usd, 0);

  return { totalUsd, providerCount: callsPerProvider.size, callCount, category, perProvider, localOnly: false };
}

export function formatCostEstimate(estimate: CostEstimate): string {
  if (estimate.localOnly) {
    return "Local mode: no API cost";
  }
  if (!estimate.callCount) {
    return "";
  }
  const amount = estimate.totalUsd < 0.001 ? "<$0.001" : `~$${estimate.totalUsd.toFixed(estimate.totalUsd < 0.01 ? 4 : 3)}`;
  // Counts billed calls, not distinct providers -- those differ only when the
  // available pool is smaller than the fan-out and a provider gets billed
  // twice. Wording left as "models" so the visible copy doesn't change.
  const modelWord = estimate.callCount === 1 ? "model" : "models";
  return `${amount} across ${estimate.callCount} ${modelWord}`;
}

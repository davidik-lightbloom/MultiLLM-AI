// Feature 3's client-side mirror of prompt_router.py's category keywords and
// provider preferences, used for the pre-send cost estimate. The real routing
// decision (Feature 1) is still always made server-side, on the refined
// prompt, by prompt_router.py.
//
// This used to be "deliberately approximate", which drifted into being wrong
// in two ways that both *overcharged* the estimate shown to the user:
//
//   1. The keyword lists had fallen behind prompt_router.py's. A prompt
//      containing "traceback" / "sql query" / "unit test" classified as
//      "general" here (4 providers billed) but as "code" server-side
//      (max_bots=2) -- a 2x overestimate.
//   2. There was no max_bots notion at all, so the estimate billed one call
//      per *provider*. Python bills one call per *bot*, capped at the
//      category's max_bots. "factual" lists 4 providers but caps at 3 bots,
//      so even a correct classification overestimated by 33%.
//
// Both tables below are now exact mirrors of prompt_router.py's
// CATEGORY_KEYWORDS and ROUTING_RULES. promptRouting.parity.test.ts parses
// the Python source and fails if they diverge again -- update both together.
import type { ProviderFamily } from "./providerPricing";

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  code: [
    "code", "function", "bug", "debug", "compile", "exception", "stack trace",
    "traceback", "refactor", "regex", "python", "javascript", "typescript",
    "sql query", "algorithm", "syntax", "api endpoint", "unit test",
    "compiler error",
  ],
  math: [
    "calculate", "equation", "solve for", "derivative", "integral", "proof",
    "theorem", "probability", "statistics", "how many", "sum of",
    "percentage", "arithmetic", "geometry",
  ],
  creative: [
    "write a story", "write a poem", "poem about", "short story",
    "creative writing", "fictional", "screenplay", "lyrics", "write a song",
    "write a scene", "imagine a world",
  ],
  factual: [
    "what is", "who is", "when did", "where is", "define", "how does",
    "explain", "history of", "capital of", "difference between",
  ],
  opinion: [
    "do you think", "your opinion", "which is better", "should i",
    "is it worth", "pros and cons", "recommend", "better choice",
  ],
};

// Mirrors ROUTING_RULES[category].provider_priority, collapsed from Python's
// provider *names* to this app's pricing families: "OpenRouter" prices as
// openai (same family in parseAvailableProviderFamilies below) and
// "Local TinyGPT" as local. Order is significant -- it's the order bots are
// handed out in, so it decides which providers a capped fan-out actually hits.
const CATEGORY_PROVIDERS: Record<string, ProviderFamily[]> = {
  code: ["groq", "openai", "local"],
  math: ["openai", "groq"],
  creative: ["gemini", "mistral"],
  factual: ["openai", "gemini", "mistral", "groq", "local"],
  opinion: ["gemini", "mistral", "openai"],
  general: ["openai", "gemini", "mistral", "groq"],
};

// Mirrors ROUTING_RULES[category].max_bots. "general" is deliberately absent:
// prompt_router.py has no rule for it, so an unclassified prompt returns
// routed=False and fans out to the full requested bot_count instead of a cap.
const CATEGORY_MAX_BOTS: Record<string, number> = {
  code: 2,
  math: 2,
  creative: 2,
  factual: 3,
  opinion: 2,
};

// Mirrors main.py's BOT_COUNT default (4) and deep mode's jump to
// ai_client.MAX_PARALLEL_BOTS (8). BOT_COUNT is env-tunable server-side, so a
// deployment that overrides it makes this estimate drift -- it's a ballpark
// shown before sending, not a bill, and the server's own token accounting
// stays authoritative either way.
export const DEFAULT_BOT_COUNT = 4;
export const DEEP_BOT_COUNT = 8;

export interface ClientRouting {
  category: string;
  providers: ProviderFamily[];
  /** The category's max_bots cap, or null for "general" (no server-side rule). */
  maxBots: number | null;
}

export function classifyPromptClient(prompt: string): ClientRouting {
  const text = prompt.toLowerCase();
  let best = "general";
  let bestHits = 0;
  let tie = false;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const hits = keywords.filter((kw) => text.includes(kw)).length;
    if (hits > bestHits) {
      best = category;
      bestHits = hits;
      tie = false;
    } else if (hits > 0 && hits === bestHits) {
      tie = true;
    }
  }

  const category = bestHits === 0 || tie ? "general" : best;
  return {
    category,
    providers: CATEGORY_PROVIDERS[category],
    maxBots: CATEGORY_MAX_BOTS[category] ?? null,
  };
}

/** Parses GET /api/query's `models` list (either the Python ensemble's real
 * provider_status lines or the demo-mode mock's plain model names) into
 * which provider families are actually available to this caller. */
export function parseAvailableProviderFamilies(models: string[]): ProviderFamily[] {
  const text = models.join(" ").toLowerCase();
  const families: ProviderFamily[] = [];
  if (/openai|gpt-|openrouter/.test(text)) families.push("openai");
  if (/gemini/.test(text)) families.push("gemini");
  if (/mistral/.test(text)) families.push("mistral");
  if (/groq/.test(text)) families.push("groq");
  if (/tinygpt|ensemble-generator/.test(text)) families.push("local");
  return families;
}

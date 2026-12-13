import { RATE_LIMITS } from "./rateLimiter";

// Single source of truth for plan pricing/feature display -- BYOK MODE
// No credit system: users bring their own provider keys and pay providers directly.
// Plans gate: Deep Review, rate limits, team features, platform API keys, support.

// Pro is EUR 5/month for Deep Review + higher rate limits + team features.
// Enterprise (299) is a placeholder -- replace once the agency tier is decided.
export const CURRENCY = "EUR";

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export type PlanId = "free" | "pro" | "enterprise";

export interface Tier {
  id: PlanId;
  name: string;
  price: number;
  tagline: string;
  rateLimit: number;
  features: string[];
  highlighted?: boolean;
}

export const TIERS: Tier[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Try the ensemble with your own keys",
    rateLimit: RATE_LIMITS.free,
    features: [
      `BYO keys: all providers (OpenAI, OpenRouter, Gemini, Mistral, Groq)`,
      `${RATE_LIMITS.free} requests/min rate limit`,
      "Query history & analytics",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: 5,
    tagline: "For individuals shipping with it daily",
    rateLimit: RATE_LIMITS.pro,
    features: [
      `BYO keys: all providers (OpenAI, OpenRouter, Gemini, Mistral, Groq)`,
      `${RATE_LIMITS.pro} requests/min rate limit`,
      "Deep Review cross-checking (2nd-pass confidence scoring)",
      "Platform API keys for programmatic access",
      "Priority support",
    ],
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 299,
    tagline: "For teams and agencies at scale",
    rateLimit: RATE_LIMITS.enterprise,
    features: [
      `BYO keys: all providers (OpenAI, OpenRouter, Gemini, Mistral, Groq)`,
      `${RATE_LIMITS.enterprise} requests/min rate limit`,
      "Multi-tenant client projects",
      "Team seats with shared keys/history",
      "Deep Review cross-checking (2nd-pass confidence scoring)",
      "Dedicated onboarding",
      "Custom contract & DPA",
    ],
  },
];
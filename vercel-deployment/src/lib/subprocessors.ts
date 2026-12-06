// The services that handle customer data on MultiLLM's behalf. One list, read by
// both /legal/subprocessors and the draft DPA (/legal/dpa), so the two can never
// disagree.
//
// Every entry is taken from what the code does (see the file named in `source`).
// Deliberately NOT recorded here: where each provider processes data, and each
// provider's own retention or training terms. We have not collected those, and a
// guess in a legal document is worse than a gap. The pages say so.

export type SubprocessorGroup = "core" | "model_provider";

export interface Subprocessor {
  id: string;
  name: string;
  group: SubprocessorGroup;
  purpose: string;
  /** What it receives, in plain words. */
  receives: string;
  /** What a customer can do to keep data from it. */
  control: string;
  /** Whether it is used on every deployment, or only when configured. */
  availability: "always" | "when_configured" | "per_request";
  /** Where in the repo the behaviour is implemented, for whoever maintains this list. */
  source: string;
}

export const LAST_REVIEWED = "26 November 2026";

export const SUBPROCESSORS: Subprocessor[] = [
  {
    id: "supabase",
    name: "Supabase",
    group: "core",
    purpose: "Database and sign-in.",
    receives:
      "Account details (email, name, plan, preferences), saved queries (your prompt, the answer, each model's answer and scores), client projects, team membership, a hash of each MultiLLM API key, and your own provider keys encrypted with AES-GCM.",
    control:
      "Send no_log on a request to keep it out of saved queries. Delete your account to remove everything above.",
    availability: "always",
    source: "supabase/schema.sql, src/lib/encryption.ts",
  },
  {
    id: "vercel",
    name: "Vercel",
    group: "core",
    purpose: "Hosts the web app and the service that combines the answers.",
    receives:
      "Every request in transit, including the prompt, and its own standard request logs (address, time, route, status).",
    control: "None per request: all traffic passes through it. no_log does not change Vercel's request logs.",
    availability: "always",
    source: "vercel.json",
  },
  {
    id: "sentry",
    name: "Sentry",
    group: "core",
    purpose: "Error reports, so faults can be fixed.",
    receives:
      "Technical details of an error (page address, stack trace, error message). Request bodies, cookies, credential headers and query strings are stripped before sending.",
    control: "An error message is text our code wrote, so we cannot promise it never contains anything from a request.",
    availability: "when_configured",
    source: "src/lib/sentryScrub.ts, api/query-ensemble/sentry_scrub.py",
  },
  {
    id: "resend",
    name: "Resend",
    group: "core",
    purpose: "Sends the few emails MultiLLM sends: a welcome message and team invitations.",
    receives: "Your email address and the message.",
    control: "Delete your account to stop them.",
    availability: "when_configured",
    source: "src/lib/email.ts",
  },
  {
    id: "upstash",
    name: "Upstash (Redis)",
    group: "core",
    purpose:
      "Shared rate-limit counters.",
    receives:
      "Counters keyed by account or IP address. No prompt or answer is stored there.",
    control:
      "Nothing but counters is kept, so there is nothing to opt out of.",
    availability: "when_configured",
    source: "src/lib/kv.ts, src/lib/rateLimiter.ts",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    group: "model_provider",
    purpose: "One of the model providers a prompt can be sent to.",
    receives: "The prompt (with sensitive-looking patterns masked by default) and the reference passages used to ground the answer.",
    control: "Only providers whose keys you have added are used. A request can be limited further with providers_only.",
    availability: "per_request",
    source: "ai_client.py (OpenAIProvider)",
  },
  {
    id: "google-gemini",
    name: "Google (Gemini)",
    group: "model_provider",
    purpose: "One of the model providers a prompt can be sent to.",
    receives: "The prompt (masked by default) and the reference passages.",
    control: "Only used if you add a key for it. A request can be limited with providers_only.",
    availability: "per_request",
    source: "ai_client.py (GeminiProvider)",
  },
  {
    id: "mistral",
    name: "Mistral",
    group: "model_provider",
    purpose: "One of the model providers a prompt can be sent to.",
    receives: "The prompt (masked by default) and the reference passages.",
    control: "Only used if you add a key for it. A request can be limited with providers_only.",
    availability: "per_request",
    source: "ai_client.py (MistralProvider)",
  },
  {
    id: "groq",
    name: "Groq",
    group: "model_provider",
    purpose: "One of the model providers a prompt can be sent to.",
    receives: "The prompt (masked by default) and the reference passages.",
    control: "Only used if you add a key for it. A request can be limited with providers_only.",
    availability: "per_request",
    source: "ai_client.py (OpenAIProvider, Groq base URL)",
  },
  {
    id: "openai",
    name: "OpenAI",
    group: "model_provider",
    purpose: "A model provider, used only when an OpenAI key is configured.",
    receives: "The prompt (masked by default) and the reference passages.",
    control: "Only used if you add a key for it. A request can be limited with providers_only.",
    availability: "when_configured",
    source: "ai_client.py (OpenAIProvider)",
  },
];

export const AVAILABILITY_LABEL: Record<Subprocessor["availability"], string> = {
  always: "Always",
  when_configured: "Only when set up for the deployment",
  per_request: "Per request, whichever are enabled",
};

export const GAPS_NOTICE =
  "We have not yet recorded where each of these processes data, or each provider's own retention and training terms. Treat those as unknown until they are added here, and read each provider's terms before sending it anything sensitive.";

// The `model` values the OpenAI-compatible API accepts. They name an ensemble
// strategy, not a single underlying model. Lives outside the route files
// because a Next.js route module may only export HTTP-method handlers and
// route config -- sharing these between /v1/chat/completions and /v1/models
// needs a plain module.

export interface ModelAlias {
  mode: "fast" | "deep";
}

export const MODEL_ALIASES: Record<string, ModelAlias> = {
  "multillm/fast": { mode: "fast" },
  "multillm/quick": { mode: "fast" },
  "multillm/deep": { mode: "deep" },
  // Deep mode today; named separately so a code-specific strategy can be
  // swapped in later without changing what callers send.
  "multillm/code": { mode: "deep" },
};

// Anything unrecognised falls back to this so a client that still sends e.g.
// "gpt-4o" keeps working instead of failing.
export const DEFAULT_MODEL = "multillm/fast";

export function resolveModel(requested: unknown): { id: string; alias: ModelAlias } {
  // Own-property check, not a truthiness lookup: "constructor", "toString" and
  // "__proto__" are truthy on any plain object, and would otherwise resolve to
  // a function with no `mode` instead of falling back to the default.
  const known =
    typeof requested === "string" && Object.prototype.hasOwnProperty.call(MODEL_ALIASES, requested);
  const id = known ? (requested as string) : DEFAULT_MODEL;
  return { id, alias: MODEL_ALIASES[id] };
}

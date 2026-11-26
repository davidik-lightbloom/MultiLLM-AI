// Which provider keys a request may be served from.
//
// Two sources, never mixed up:
//  - the customer's OWN keys ("byok_only"): paid accounts. The platform's keys
//    are never loaded for them, so their usage is served by, and billed to,
//    their own provider accounts.
//  - the platform POOL ("pool_fallback"): anonymous visitors, free accounts and
//    trial/pilot accounts. Own keys (if they added any) are tried first, then
//    the pool, which is capped (lib/poolCap.ts) and cached (lib/responseCache.ts).
//
// A trial/pilot account is any account with a plan_expires_at, however it was
// provisioned (scripts/demo-account.mjs always sets one): a pilot on a paid
// plan is still on the pool until it expires.

export type KeyPolicy = "byok_only" | "pool_fallback";

export interface SourceDecision {
  keyPolicy: KeyPolicy;
  /** Whether this caller may draw on the platform pool at all. */
  poolEligible: boolean;
}

export function resolveKeyPolicy(params: {
  plan?: string | null;
  planExpiresAt?: string | null;
  /** Rollout switch (POOL_FOR_PAID=1): let paid accounts use the pool too. */
  paidMayUsePool?: boolean;
}): SourceDecision {
  const isAnonymous = !params.plan;
  const poolEligible =
    isAnonymous ||
    params.plan === "free" ||
    Boolean(params.planExpiresAt) ||
    params.paidMayUsePool === true;
  return { keyPolicy: poolEligible ? "pool_fallback" : "byok_only", poolEligible };
}

export function paidMayUsePool(env: Record<string, string | undefined> = process.env): boolean {
  return env.POOL_FOR_PAID === "1";
}

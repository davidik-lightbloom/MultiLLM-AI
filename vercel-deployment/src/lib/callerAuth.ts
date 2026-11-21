import type { NextRequest } from "next/server";
import { authenticateApiKey } from "@/lib/apiKeyAuth";
import { getAuthenticatedUserId } from "@/lib/supabase/serverAuth";
import { getTeamContext } from "@/lib/supabase/team";

export interface CallerTenant {
  /** The tenant (team owner) whose data this caller may read. */
  tenantId: string;
  /** Set only for API-key callers, so they can be rate limited per key. */
  apiKey: { keyId: string; tier: "free" | "pro" | "enterprise" } | null;
}

/**
 * Resolves who is calling a read endpoint and whose data they may see: an
 * `Authorization: Bearer mllm_...` key (its owner is the tenant) or, failing
 * that, the signed-in dashboard session (resolved to their team owner's
 * tenant, the same rule /api/query uses). Returns null when neither is
 * present. Nothing here is ever read from the request body or query string.
 */
export async function resolveCallerTenant(req: NextRequest): Promise<CallerTenant | null> {
  const apiKeyAuth = await authenticateApiKey(req);
  if (apiKeyAuth) {
    return { tenantId: apiKeyAuth.userId, apiKey: { keyId: apiKeyAuth.keyId, tier: apiKeyAuth.tier } };
  }
  const sessionUserId = await getAuthenticatedUserId();
  if (!sessionUserId) return null;
  const { tenantId } = await getTeamContext(sessionUserId);
  return { tenantId, apiKey: null };
}

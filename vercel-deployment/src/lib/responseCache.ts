// Response cache for pool-served queries, so an identical question does not
// spend the pool twice. Deliberately narrow:
//  - only for requests served entirely from the platform pool: never when the
//    caller's own provider keys are involved, never for local-only, Deep Review
//    or streaming requests, and never when the caller sends cache:false;
//  - scoped to the caller (their account, or their IP when anonymous), so one
//    customer's prompt and answer are never served to another;
//  - only complete answers (a partial ensemble is not pinned for hours);
//  - the key is a SHA-256 of the normalized request, and entries expire
//    (POOL_CACHE_TTL_SECONDS, default 6 hours; 0 turns the cache off).
// A hit costs the caller no credit and no pool allowance, and the response says
// so (`cache.hit`, header x-multillm-cache).

import { createHash } from "node:crypto";
import { kvGetJson, kvSetJson } from "@/lib/kv";

export const DEFAULT_CACHE_TTL_SECONDS = 6 * 60 * 60;

export function cacheTtlSeconds(env: Record<string, string | undefined> = process.env): number {
  const raw = env.POOL_CACHE_TTL_SECONDS;
  if (raw === undefined || raw.trim() === "") return DEFAULT_CACHE_TTL_SECONDS;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : DEFAULT_CACHE_TTL_SECONDS;
}

export interface CacheKeyParts {
  /** "user:<tenant>" or "ip:<address>": whose cache this is. */
  scope: string;
  prompt: string;
  mode: string;
  botCount?: number;
  topK?: number;
  providersOnly?: string[];
  privacyRedaction?: boolean;
}

const normalizePrompt = (prompt: string) => prompt.trim().replace(/\s+/g, " ");

export function buildCacheKey(parts: CacheKeyParts): string {
  const canonical = JSON.stringify([
    parts.scope,
    normalizePrompt(parts.prompt),
    parts.mode,
    parts.botCount ?? null,
    parts.topK ?? null,
    (parts.providersOnly ?? []).map((p) => p.toLowerCase()).sort(),
    parts.privacyRedaction ?? null,
  ]);
  return `qcache:${createHash("sha256").update(canonical).digest("hex")}`;
}

interface Stored {
  result: unknown;
  decision: string | null;
  storedAt: number;
}

export interface CacheHit {
  result: any;
  decision: string | null;
  ageSeconds: number;
}

export async function getCachedResult(key: string, now: number = Date.now()): Promise<CacheHit | null> {
  const stored = await kvGetJson<Stored>(key);
  if (!stored || typeof stored !== "object" || !("result" in stored)) return null;
  return {
    result: stored.result,
    decision: stored.decision ?? null,
    ageSeconds: Math.max(0, Math.round((now - stored.storedAt) / 1000)),
  };
}

/** Whether a finished ensemble result is worth caching: an answer, no failures. */
export function isCacheable(result: any): boolean {
  return (
    typeof result?.answer === "string" &&
    result.answer.length > 0 &&
    (!Array.isArray(result.provider_failures) || result.provider_failures.length === 0)
  );
}

export async function putCachedResult(
  key: string,
  result: unknown,
  decision: string | null,
  ttlSeconds: number,
  now: number = Date.now(),
): Promise<void> {
  await kvSetJson(key, { result, decision, storedAt: now } satisfies Stored, ttlSeconds);
}

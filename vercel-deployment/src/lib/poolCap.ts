// Daily caps on how much of the platform pool trial/pilot traffic may use.
//
// Counts queries, not provider calls (one query fans out to several models).
// Two caps, both per UTC day:
//  - per account (a signed-in account, or an IP for anonymous callers):
//    POOL_DAILY_QUERIES_PER_ACCOUNT, default 30
//  - global, across everyone: POOL_DAILY_QUERIES_GLOBAL, default 1000
// Setting either to 0 turns the pool off for that scope (a kill switch). A
// value that is not a non-negative number falls back to the default.
//
// Cached answers (lib/responseCache.ts) do not count: they use no provider.

import { kvIncr } from "@/lib/kv";

export const DEFAULT_POOL_PER_ACCOUNT_DAILY = 30;
export const DEFAULT_POOL_GLOBAL_DAILY = 1000;

export interface PoolLimits {
  perAccountDaily: number;
  globalDaily: number;
}

function limit(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export function getPoolLimits(env: Record<string, string | undefined> = process.env): PoolLimits {
  return {
    perAccountDaily: limit(env.POOL_DAILY_QUERIES_PER_ACCOUNT, DEFAULT_POOL_PER_ACCOUNT_DAILY),
    globalDaily: limit(env.POOL_DAILY_QUERIES_GLOBAL, DEFAULT_POOL_GLOBAL_DAILY),
  };
}

export type PoolCapReason = "pool_account_daily_cap" | "pool_global_daily_cap";

export type PoolCapResult =
  | { allowed: true }
  | { allowed: false; reason: PoolCapReason; retryAfterSeconds: number };

function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

function secondsUntilUtcMidnight(now: Date): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}

/**
 * Spends one pool query for `accountKey` (e.g. "user:<id>" or "ip:<addr>").
 * The store failing open means a Redis outage lets requests through rather than
 * blocking everyone, same as the rate limiter.
 */
export async function consumePoolAllowance(accountKey: string, now: Date = new Date()): Promise<PoolCapResult> {
  const limits = getPoolLimits();
  const retryAfterSeconds = secondsUntilUtcMidnight(now);
  const day = utcDay(now);
  const ttl = 26 * 60 * 60;

  if (limits.perAccountDaily === 0) {
    return { allowed: false, reason: "pool_account_daily_cap", retryAfterSeconds };
  }
  if (limits.globalDaily === 0) {
    return { allowed: false, reason: "pool_global_daily_cap", retryAfterSeconds };
  }

  const account = await kvIncr(`pool:account:${accountKey}:${day}`, ttl);
  if (account !== null && account > limits.perAccountDaily) {
    return { allowed: false, reason: "pool_account_daily_cap", retryAfterSeconds };
  }
  const global = await kvIncr(`pool:global:${day}`, ttl);
  if (global !== null && global > limits.globalDaily) {
    return { allowed: false, reason: "pool_global_daily_cap", retryAfterSeconds };
  }
  return { allowed: true };
}

// Tiny key-value store for counters and cached JSON, with the same two
// backends and the same fail-open stance as lib/rateLimiter.ts:
//  - Upstash Redis (REST) when UPSTASH_REDIS_REST_URL/TOKEN (or the Vercel
//    Marketplace's KV_REST_API_URL/TOKEN) are set -- shared across every
//    serverless instance.
//  - An in-memory, per-process Map otherwise -- fine for one instance and for
//    local development, but each instance then keeps its own counts and cache.
// Redis being unreachable never blocks a request: reads return null and writes
// are dropped, so callers must treat the store as best-effort.

const MAX_MEMORY_ENTRIES = 500;

interface MemoryEntry {
  value: unknown;
  expiresAt: number;
}

const memory = new Map<string, MemoryEntry>();

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

export function kvUsesRedis(): boolean {
  return redisConfig() !== null;
}

// POST with the command as a JSON array, so large values (a cached answer) are
// never squeezed into a URL the way GET-style commands would be.
async function redis(command: (string | number)[]): Promise<any> {
  const cfg = redisConfig()!;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash command failed: ${res.status}`);
  return (await res.json()).result;
}

function memoryGet(key: string): MemoryEntry | null {
  const entry = memory.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    memory.delete(key);
    return null;
  }
  return entry;
}

function memorySet(key: string, value: unknown, ttlSeconds: number) {
  if (memory.size >= MAX_MEMORY_ENTRIES && !memory.has(key)) {
    // Maps iterate in insertion order, so the first key is the oldest.
    const oldest = memory.keys().next().value;
    if (oldest !== undefined) memory.delete(oldest);
  }
  memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

/**
 * Adds one to a counter that expires `ttlSeconds` after it was created, and
 * returns the new count. Returns null if the store is unreachable (fail open).
 */
export async function kvIncr(key: string, ttlSeconds: number): Promise<number | null> {
  if (kvUsesRedis()) {
    try {
      const count = Number(await redis(["INCR", key]));
      // Only the request that created the key sets its TTL, so later hits
      // don't keep pushing the expiry out.
      if (count === 1) await redis(["EXPIRE", key, ttlSeconds]);
      return count;
    } catch (err) {
      console.warn("kv: Redis unavailable for INCR, failing open:", err);
      return null;
    }
  }
  const existing = memoryGet(key);
  const count = (typeof existing?.value === "number" ? existing.value : 0) + 1;
  memorySet(key, count, existing ? Math.max(1, Math.ceil((existing.expiresAt - Date.now()) / 1000)) : ttlSeconds);
  return count;
}

export async function kvGetJson<T>(key: string): Promise<T | null> {
  if (kvUsesRedis()) {
    try {
      const raw = await redis(["GET", key]);
      return typeof raw === "string" ? (JSON.parse(raw) as T) : null;
    } catch (err) {
      console.warn("kv: Redis unavailable for GET, treating as a miss:", err);
      return null;
    }
  }
  return (memoryGet(key)?.value as T | undefined) ?? null;
}

export async function kvSetJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  if (kvUsesRedis()) {
    try {
      await redis(["SET", key, JSON.stringify(value), "EX", ttlSeconds]);
    } catch (err) {
      console.warn("kv: Redis unavailable for SET, dropping the write:", err);
    }
    return;
  }
  memorySet(key, value, ttlSeconds);
}

/** Test hook: forget everything held in memory. */
export function __clearKvMemory() {
  memory.clear();
}

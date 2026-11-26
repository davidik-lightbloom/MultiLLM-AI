import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __clearKvMemory, kvGetJson, kvIncr, kvSetJson } from "./kv";
import { paidMayUsePool, resolveKeyPolicy } from "./providerSource";
import { consumePoolAllowance, getPoolLimits } from "./poolCap";
import { buildCacheKey, cacheTtlSeconds, getCachedResult, isCacheable, putCachedResult } from "./responseCache";

beforeEach(() => {
  __clearKvMemory();
  // These tests exercise the in-memory backend.
  for (const name of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"]) {
    vi.stubEnv(name, "");
  }
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("resolveKeyPolicy", () => {
  it("puts paid accounts on their own keys only", () => {
    expect(resolveKeyPolicy({ plan: "pro" })).toEqual({ keyPolicy: "byok_only", poolEligible: false });
    expect(resolveKeyPolicy({ plan: "enterprise", planExpiresAt: null })).toEqual({
      keyPolicy: "byok_only",
      poolEligible: false,
    });
  });

  it("puts anonymous, free and trial/pilot accounts on the pool", () => {
    expect(resolveKeyPolicy({}).keyPolicy).toBe("pool_fallback");
    expect(resolveKeyPolicy({ plan: "free" }).keyPolicy).toBe("pool_fallback");
    // A pilot provisioned on a paid plan with an expiry is still a pilot.
    expect(resolveKeyPolicy({ plan: "pro", planExpiresAt: "2026-12-31T00:00:00Z" }).keyPolicy).toBe("pool_fallback");
  });

  it("lets a rollout switch put paid accounts on the pool", () => {
    expect(resolveKeyPolicy({ plan: "pro", paidMayUsePool: true }).keyPolicy).toBe("pool_fallback");
    expect(paidMayUsePool({ POOL_FOR_PAID: "1" })).toBe(true);
    expect(paidMayUsePool({})).toBe(false);
  });
});

describe("kv (in-memory backend)", () => {
  it("counts up and expires", async () => {
    vi.useFakeTimers();
    expect(await kvIncr("c", 10)).toBe(1);
    expect(await kvIncr("c", 10)).toBe(2);
    vi.advanceTimersByTime(11_000);
    expect(await kvIncr("c", 10)).toBe(1);
    vi.useRealTimers();
  });

  it("round-trips JSON and expires it", async () => {
    vi.useFakeTimers();
    await kvSetJson("k", { a: 1 }, 5);
    expect(await kvGetJson("k")).toEqual({ a: 1 });
    vi.advanceTimersByTime(6_000);
    expect(await kvGetJson("k")).toBeNull();
    vi.useRealTimers();
  });
});

describe("kv (Redis backend)", () => {
  it("sends commands as a JSON POST body, not in the URL, and fails open when unreachable", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "tok");
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: 1 }) });
    vi.stubGlobal("fetch", fetchSpy);

    await kvSetJson("k", { big: "x".repeat(5000) }, 60);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://redis.example");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body).slice(0, 2)).toEqual(["SET", "k"]);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await kvIncr("c", 10)).toBeNull();
    expect(await kvGetJson("k")).toBeNull();
  });
});

describe("pool caps", () => {
  it("uses sensible defaults and ignores junk values", () => {
    expect(getPoolLimits({})).toEqual({ perAccountDaily: 30, globalDaily: 1000 });
    expect(getPoolLimits({ POOL_DAILY_QUERIES_PER_ACCOUNT: "abc", POOL_DAILY_QUERIES_GLOBAL: "-5" })).toEqual({
      perAccountDaily: 30,
      globalDaily: 1000,
    });
    expect(getPoolLimits({ POOL_DAILY_QUERIES_PER_ACCOUNT: "0" }).perAccountDaily).toBe(0);
  });

  it("allows up to the per-account cap, then refuses with a retry time", async () => {
    vi.stubEnv("POOL_DAILY_QUERIES_PER_ACCOUNT", "2");
    const now = new Date("2026-11-25T18:00:00Z");
    expect((await consumePoolAllowance("user:a", now)).allowed).toBe(true);
    expect((await consumePoolAllowance("user:a", now)).allowed).toBe(true);
    const third = await consumePoolAllowance("user:a", now);
    expect(third).toEqual({ allowed: false, reason: "pool_account_daily_cap", retryAfterSeconds: 6 * 3600 });
    // Another account is unaffected.
    expect((await consumePoolAllowance("user:b", now)).allowed).toBe(true);
  });

  it("enforces the global cap across accounts", async () => {
    vi.stubEnv("POOL_DAILY_QUERIES_GLOBAL", "2");
    const now = new Date("2026-11-25T18:00:00Z");
    await consumePoolAllowance("user:a", now);
    await consumePoolAllowance("user:b", now);
    const blocked = await consumePoolAllowance("user:c", now);
    expect(blocked).toMatchObject({ allowed: false, reason: "pool_global_daily_cap" });
  });

  it("resets on the next UTC day", async () => {
    vi.stubEnv("POOL_DAILY_QUERIES_PER_ACCOUNT", "1");
    await consumePoolAllowance("user:a", new Date("2026-11-25T23:00:00Z"));
    expect((await consumePoolAllowance("user:a", new Date("2026-11-25T23:30:00Z"))).allowed).toBe(false);
    expect((await consumePoolAllowance("user:a", new Date("2026-11-26T00:05:00Z"))).allowed).toBe(true);
  });

  it("treats 0 as a kill switch", async () => {
    vi.stubEnv("POOL_DAILY_QUERIES_GLOBAL", "0");
    expect(await consumePoolAllowance("user:a")).toMatchObject({ allowed: false, reason: "pool_global_daily_cap" });
  });
});

describe("response cache", () => {
  const base = { scope: "user:a", prompt: "What is REST?", mode: "fast" };

  it("builds the same key for the same request, ignoring whitespace and provider order/case", () => {
    expect(buildCacheKey(base)).toBe(buildCacheKey({ ...base, prompt: "  What   is REST? " }));
    expect(buildCacheKey({ ...base, providersOnly: ["Groq", "gemini"] })).toBe(
      buildCacheKey({ ...base, providersOnly: ["gemini", "groq"] }),
    );
  });

  it("builds different keys when anything that changes the answer differs", () => {
    const key = buildCacheKey(base);
    expect(buildCacheKey({ ...base, mode: "deep" })).not.toBe(key);
    expect(buildCacheKey({ ...base, prompt: "What is gRPC?" })).not.toBe(key);
    expect(buildCacheKey({ ...base, botCount: 6 })).not.toBe(key);
    // Never shared between callers.
    expect(buildCacheKey({ ...base, scope: "user:b" })).not.toBe(key);
    expect(buildCacheKey({ ...base, scope: "ip:1.2.3.4" })).not.toBe(key);
  });

  it("does not put the prompt in the key", () => {
    expect(buildCacheKey({ ...base, prompt: "my secret plan" })).not.toContain("secret");
  });

  it("stores and returns a result with its age, and expires it", async () => {
    vi.useFakeTimers();
    const key = buildCacheKey(base);
    await putCachedResult(key, { answer: "x" }, "mode=fast", 60, 1_000_000);
    const hit = await getCachedResult(key, 1_000_000 + 42_000);
    expect(hit).toEqual({ result: { answer: "x" }, decision: "mode=fast", ageSeconds: 42 });
    vi.advanceTimersByTime(61_000);
    expect(await getCachedResult(key)).toBeNull();
    vi.useRealTimers();
  });

  it("only caches complete answers", () => {
    expect(isCacheable({ answer: "ok", provider_failures: [] })).toBe(true);
    expect(isCacheable({ answer: "ok" })).toBe(true);
    expect(isCacheable({ answer: "ok", provider_failures: [{ reason: "timeout" }] })).toBe(false);
    expect(isCacheable({ answer: "" })).toBe(false);
    expect(isCacheable(null)).toBe(false);
  });

  it("reads the TTL from the environment, with 0 turning the cache off", () => {
    expect(cacheTtlSeconds({})).toBe(6 * 3600);
    expect(cacheTtlSeconds({ POOL_CACHE_TTL_SECONDS: "0" })).toBe(0);
    expect(cacheTtlSeconds({ POOL_CACHE_TTL_SECONDS: "junk" })).toBe(6 * 3600);
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

// The /v1/chat/completions adapter calls the /api/query POST handler
// directly, so it must mock exactly the same modules the query route's own
// tests do -- otherwise the real Supabase client and fetch run in tests.
const mocks = vi.hoisted(() => ({
  getAuthenticatedUserId: vi.fn(),
  authenticateApiKey: vi.fn(),
  getProfile: vi.fn(),
  consumeCredits: vi.fn(),
  getApiKeys: vi.fn(),
  getClientProject: vi.fn(),
  incrementApiKeyUsage: vi.fn(),
  checkRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  decryptApiKey: vi.fn(),
  insertQuery: vi.fn(),
  getTodayProviderSpendUsd: vi.fn(),
  recordQueryError: vi.fn(),
  getTeamContext: vi.fn(),
}));

vi.mock("@/lib/supabase/serverAuth", () => ({
  getAuthenticatedUserId: mocks.getAuthenticatedUserId,
}));
vi.mock("@/lib/apiKeyAuth", () => ({
  authenticateApiKey: mocks.authenticateApiKey,
}));
vi.mock("@/lib/supabase/services", () => ({
  getProfile: mocks.getProfile,
  consumeCredits: mocks.consumeCredits,
  getApiKeys: mocks.getApiKeys,
  getClientProject: mocks.getClientProject,
  incrementApiKeyUsage: mocks.incrementApiKeyUsage,
  getTodayProviderSpendUsd: mocks.getTodayProviderSpendUsd,
  recordQueryError: mocks.recordQueryError,
}));
vi.mock("@/lib/supabase/client", () => ({
  createServerSupabaseClient: () => ({
    from: () => ({ insert: mocks.insertQuery }),
  }),
}));
vi.mock("@/lib/rateLimiter", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getClientIp: mocks.getClientIp,
}));
vi.mock("@/lib/encryption", () => ({
  decryptApiKey: mocks.decryptApiKey,
}));
vi.mock("@/lib/supabase/team", () => ({
  getTeamContext: mocks.getTeamContext,
}));

import { POST, OPTIONS } from "./route";
import { __clearKvMemory } from "@/lib/kv";

const BASE_PROFILE = {
  id: "user-1",
  email: "user@example.com",
  name: "Test User",
  plan: "free" as const,
  credits: 100,
  credits_period_start: "2026-01-01T00:00:00Z",
  plan_expires_at: null as string | null,
  is_active: true,
  local_only_mode: false,
  default_mode: "fast" as const,
  enabled_skills: ["general"],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function v1Request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost:3000/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const ENSEMBLE_OK = {
  answer: "The merged answer.",
  candidates: [{ provider_name: "Google Gemini", model: "gemini", text: "cand" }],
  sources: [],
  metrics: { top_score: 0.9, latency_ms: 1200, carbon_saved_g: 0, emissions_g: 0.001 },
  providers_used: ["Google Gemini"],
  request_id: "req-1",
  routing: { category: "general", confidence: 0, mode: "fast" },
  provider_failures: [],
};


// Builds the SSE body the Python ensemble streams back, from a list of events.
function sseBody(events: object[], opts: { splitAt?: number } = {}) {
  const text = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
  const bytes = new TextEncoder().encode(text);
  // Optionally deliver in two network chunks to exercise buffering across a
  // split in the middle of an event.
  const parts = opts.splitAt ? [bytes.slice(0, opts.splitAt), bytes.slice(opts.splitAt)] : [bytes];
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) controller.enqueue(part);
      controller.close();
    },
  });
}

// Reads a streamed Response into the parsed `data:` frames (and whether the
// literal [DONE] sentinel arrived last).
async function readFrames(res: Response) {
  const text = await res.text();
  const frames = text
    .split("\n\n")
    .map((f) => f.trim())
    .filter(Boolean)
    .map((f) => f.replace(/^data:\s*/, ""));
  const sawDone = frames[frames.length - 1] === "[DONE]";
  const json = frames.filter((f) => f !== "[DONE]").map((f) => JSON.parse(f));
  return { json, sawDone };
}

describe("POST /v1/chat/completions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Pool counters and the response cache live in module memory; start clean.
    __clearKvMemory();
    mocks.authenticateApiKey.mockResolvedValue(null);
    mocks.getAuthenticatedUserId.mockResolvedValue("user-1");
    mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE });
    mocks.getApiKeys.mockResolvedValue([]);
    mocks.getClientProject.mockResolvedValue(null);
    mocks.consumeCredits.mockResolvedValue({ success: true, remainingCredits: 99 });
    mocks.getClientIp.mockReturnValue("127.0.0.1");
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });
    mocks.insertQuery.mockResolvedValue({ data: null, error: null });
    mocks.getTeamContext.mockImplementation(async (userId: string) => ({ tenantId: userId, role: "owner" }));
    mocks.getTodayProviderSpendUsd.mockResolvedValue(0);
    mocks.recordQueryError.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps messages[] to a prompt and returns an OpenAI-shaped completion", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ENSEMBLE_OK,
        headers: new Headers({ "x-multillm-decision": "mode=fast; bots=4" }),
      })
    );

    const res = await POST(
      v1Request({
        model: "multillm/fast",
        messages: [{ role: "user", content: "What is 2+2?" }],
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.object).toBe("chat.completion");
    expect(json.choices[0].message.role).toBe("assistant");
    expect(json.choices[0].message.content).toBe("The merged answer.");
    expect(json.choices[0].finish_reason).toBe("stop");
    expect(json.usage.total_tokens).toBeGreaterThan(0);
    expect(json.model).toBe("multillm/fast");
    // Decision header preserved through the adapter.
    expect(res.headers.get("x-multillm-decision")).toBe("mode=fast; bots=4");
  });

  it("flattens system and user turns instead of dropping the system prompt", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ENSEMBLE_OK,
      headers: new Headers(),
    });
    vi.stubGlobal("fetch", fetchSpy);

    await POST(
      v1Request({
        model: "multillm/fast",
        messages: [
          { role: "system", content: "Be terse." },
          { role: "user", content: "Hi" },
        ],
      })
    );

    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sentBody.prompt).toContain("system: Be terse.");
    expect(sentBody.prompt).toContain("user: Hi");
  });

  it("maps unknown models to multillm/fast and maps multillm/deep to mode=deep", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ENSEMBLE_OK,
      headers: new Headers(),
    });
    vi.stubGlobal("fetch", fetchSpy);

    await POST(v1Request({ model: "gpt-4o", messages: [{ role: "user", content: "x1" }] }));
    expect(JSON.parse(fetchSpy.mock.calls[0][1].body).mode).toBe("fast");

    await POST(v1Request({ model: "multillm/deep", messages: [{ role: "user", content: "x2" }] }));
    expect(JSON.parse(fetchSpy.mock.calls[1][1].body).mode).toBe("deep");

    await POST(v1Request({ model: "multillm/code", messages: [{ role: "user", content: "x3" }] }));
    expect(JSON.parse(fetchSpy.mock.calls[2][1].body).mode).toBe("deep");
  });

  it("forwards provider/cost/latency constraints to the query path", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ENSEMBLE_OK,
      headers: new Headers(),
    });
    vi.stubGlobal("fetch", fetchSpy);

    await POST(
      v1Request({
        model: "multillm/fast",
        messages: [{ role: "user", content: "x" }],
        providers_only: ["gemini"],
        max_cost_usd: 0.01,
        max_latency_ms: 5000,
      })
    );

    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(sentBody.providers_only).toEqual(["gemini"]);
    expect(sentBody.max_cost_usd).toBe(0.01);
    expect(sentBody.max_latency_ms).toBe(5000);
  });

  it("answers failures in OpenAI's error shape, keeping status, code and request id (e.g. 402 out of credits)", async () => {
    mocks.consumeCredits.mockResolvedValue({ success: false });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(
      v1Request({ model: "multillm/fast", messages: [{ role: "user", content: "x" }] }, { "x-request-id": "req-abc" }),
    );
    const json = await res.json();

    expect(res.status).toBe(402);
    // The official SDKs read error.message; a bare string here would show up
    // as a blank error in the caller's app.
    expect(typeof json.error).toBe("object");
    expect(json.error.message).toMatch(/credits/i);
    expect(json.error.type).toBe("insufficient_quota");
    expect(json.error.param).toBeNull();
    expect(res.headers.get("x-request-id")).toBe("req-abc");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("keeps the machine-readable code and Retry-After on a rate-limit error", async () => {
    mocks.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 17, reason: "anon_daily_cap" });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(v1Request({ model: "multillm/fast", messages: [{ role: "user", content: "x" }] }));
    const json = await res.json();

    expect(res.status).toBe(429);
    expect(json.error.type).toBe("rate_limit_error");
    expect(json.error.code).toBe("anon_daily_cap");
    expect(res.headers.get("Retry-After")).toBe("17");
  });

  it("tells a paid account with no keys to add one, as an invalid_request_error", async () => {
    mocks.getProfile.mockResolvedValue({ ...BASE_PROFILE, plan: "pro" });
    vi.stubGlobal("fetch", vi.fn());

    const res = await POST(v1Request({ model: "multillm/fast", messages: [{ role: "user", content: "x" }] }));
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error.code).toBe("PROVIDER_KEY_REQUIRED");
    expect(json.error.type).toBe("invalid_request_error");
  });

  it("allows cross-origin browser calls: CORS headers on success and a 204 preflight", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ENSEMBLE_OK, headers: new Headers() }),
    );

    const res = await POST(v1Request({ model: "multillm/fast", messages: [{ role: "user", content: "cors" }] }));
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("access-control-expose-headers")).toMatch(/x-request-id/);

    const pre = await OPTIONS();
    expect(pre.status).toBe(204);
    expect(pre.headers.get("access-control-allow-methods")).toMatch(/POST/);
    expect(pre.headers.get("access-control-allow-headers")).toMatch(/Authorization/);
  });

  it("reports which key source answered and whether the cache did, under _multillm", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ENSEMBLE_OK, headers: new Headers() }),
    );

    const json = await (await POST(v1Request({ model: "multillm/fast", messages: [{ role: "user", content: "src" }] }))).json();

    expect(json._multillm.provider_source).toBe("pool");
    expect(json._multillm.cache.status).toBe("miss");
  });

  it("rejects a request with no messages (empty prompt) with 400", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const res = await POST(v1Request({ model: "multillm/fast", messages: [] }));
    expect(res.status).toBe(400);
  });

  describe("stream: true", () => {
    function streamResponse(events: object[], opts?: { splitAt?: number }) {
      return {
        ok: true,
        status: 200,
        body: sseBody(events, opts),
        headers: new Headers({ "x-multillm-decision": "mode=fast; bots=4" }),
      };
    }

    const streamReq = () =>
      v1Request({ model: "multillm/fast", stream: true, messages: [{ role: "user", content: "Say hello to me" }] });

    it("re-wraps tokens as OpenAI delta chunks and ends with a stop chunk and [DONE]", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          streamResponse([
            { event: "status", stage: "querying_models" },
            { event: "token", text: "Hello " },
            { event: "token", text: "world" },
            { event: "done", answer: "Hello world", metrics: {} },
          ])
        )
      );

      const res = await POST(streamReq());
      const { json, sawDone } = await readFrames(res);

      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toMatch(/text\/event-stream/);
      expect(res.headers.get("x-multillm-decision")).toBe("mode=fast; bots=4");
      expect(sawDone).toBe(true);

      // First chunk carries the assistant role, as OpenAI's does.
      expect(json[0].choices[0].delta).toEqual({ role: "assistant", content: "" });
      // Token chunks, in order; the status event produced no frame.
      const content = json.map((c) => c.choices?.[0]?.delta?.content ?? "").join("");
      expect(content).toBe("Hello world");
      for (const chunk of json) expect(chunk.object).toBe("chat.completion.chunk");
      // Terminal chunk: finish_reason "stop" with a usage estimate.
      const last = json[json.length - 1];
      expect(last.choices[0].finish_reason).toBe("stop");
      expect(last.usage.prompt_tokens).toBeGreaterThan(0);
      expect(last.usage.completion_tokens).toBeGreaterThan(0);
      expect(last.usage.total_tokens).toBe(last.usage.prompt_tokens + last.usage.completion_tokens);
    });

    it("reassembles an event split across network chunks", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          streamResponse(
            [
              { event: "token", text: "split-me" },
              { event: "done", answer: "split-me", metrics: {} },
            ],
            { splitAt: 20 }
          )
        )
      );

      const { json } = await readFrames(await POST(streamReq()));
      expect(json.map((c) => c.choices?.[0]?.delta?.content ?? "").join("")).toBe("split-me");
    });

    it("reports an upstream error event as an error frame, with no stop chunk", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          streamResponse([
            { event: "token", text: "partial" },
            { event: "error", detail: "All providers failed" },
          ])
        )
      );

      const { json, sawDone } = await readFrames(await POST(streamReq()));
      const errorFrame = json.find((c) => c.error);

      expect(errorFrame.error.message).toBe("All providers failed");
      expect(errorFrame.error.type).toBe("server_error");
      expect(json.some((c) => c.choices?.[0]?.finish_reason === "stop")).toBe(false);
      expect(sawDone).toBe(true);
    });

    it("treats a stream that ends without a done event as a failure, not a blank success", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(streamResponse([{ event: "token", text: "cut off" }]))
      );

      const { json } = await readFrames(await POST(streamReq()));

      expect(json.find((c) => c.error)?.error.message).toMatch(/ended before/i);
      expect(json.some((c) => c.choices?.[0]?.finish_reason === "stop")).toBe(false);
    });

    it("passes a pre-stream failure (402 out of credits) through as a normal JSON error", async () => {
      mocks.consumeCredits.mockResolvedValue({ success: false });
      vi.stubGlobal("fetch", vi.fn());

      const res = await POST(streamReq());

      expect(res.status).toBe(402);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
    });
  });
});

import { NextRequest, NextResponse } from "next/server";

// OpenAI-compatible chat-completions endpoint.
//
// This is a thin protocol adapter, NOT a second implementation of the query
// pipeline. It translates an OpenAI-shaped request into the internal
// /api/query shape, calls that handler directly (same process, no HTTP hop),
// and maps the result back. That means every guarantee /api/query provides --
// API-key auth, per-tier rate limits, atomic credit decrement, the daily spend
// cap, BYO provider keys, query-history logging, the x-multillm-decision
// header -- applies to /v1/chat/completions identically, with no code
// duplicated between the two routes.
//
// Not supported (deliberately, and ignored with a comment): temperature,
// top_p, max_tokens, frequency/presence penalties, tools, tool_choice,
// response_format. The ensemble generates one merged text answer; it does not
// expose per-provider sampling controls or function calling today. Fields we
// don't use are dropped rather than proxied so no caller mistakes them for a
// working knob.
//
// Supported `model` values are aliases that select the ensemble strategy:
//   multillm/fast  -> small ensemble, quicker answer
//   multillm/deep  -> larger ensemble (and Deep Review on paid plans)
//   multillm/code  -> deep mode (a separate name so a code strategy can be added later)
// Anything else falls back to multillm/fast so old clients keep working.
// The alias table lives in src/lib/modelAliases.ts, shared with /v1/models.

import { POST as queryPost } from "@/app/api/query/route";
import { resolveModel } from "@/lib/modelAliases";
import { estimateTokens } from "@/lib/providerCost";
import { CORS_HEADERS, preflightResponse, toOpenAiErrorResponse } from "@/lib/openaiCompat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface IncomingMessage {
  role?: string;
  content?: string | null;
}

function messagesToPrompt(messages: unknown): string {
  // Collapse the conversation into one prompt string. The ensemble is
  // single-turn (no conversation state), so system/assistant/user turns are
  // flattened with role labels rather than dropped -- a system instruction
  // that vanished would silently change behaviour.
  if (!Array.isArray(messages)) return "";
  return messages
    .map((m) => {
      const msg = (m || {}) as IncomingMessage;
      const role = typeof msg.role === "string" ? msg.role : "user";
      const content = typeof msg.content === "string" ? msg.content : "";
      return content ? `${role}: ${content}` : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

// Browser clients send a preflight before the real request.
export async function OPTIONS() {
  return preflightResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  // `model` echoed back to the caller is the alias we actually applied, so an
  // unrecognised name visibly resolves to multillm/fast rather than pretending.
  const { id: requestedModel, alias } = resolveModel(body?.model);

  const internalBody: Record<string, unknown> = {
    prompt: messagesToPrompt(body?.messages),
    mode: alias.mode,
    stream: body?.stream === true,
  };
  // Forward the caller's own provider allowlist / cost / latency constraints
  // if they used them; these are documented on /api/query too.
  if (Array.isArray(body?.providers_only)) internalBody.providers_only = body.providers_only;
  if (body?.no_log === true) internalBody.no_log = true;
  if (typeof body?.max_cost_usd === "number") internalBody.max_cost_usd = body.max_cost_usd;
  if (typeof body?.max_latency_ms === "number") internalBody.max_latency_ms = body.max_latency_ms;

  // Re-enter the real handler with a synthetic request. Auth comes from the
  // original Authorization header (Bearer mllm_...), which queryPost reads
  // itself -- so nothing needs to be copied across.
  const internalRequest = new Request(req.url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(req.headers.get("authorization") ? { authorization: req.headers.get("authorization")! } : {}),
      ...(req.headers.get("x-request-id") ? { "x-request-id": req.headers.get("x-request-id")! } : {}),
      ...(req.headers.get("x-multillm-no-log") ? { "x-multillm-no-log": req.headers.get("x-multillm-no-log")! } : {}),
    },
    body: JSON.stringify(internalBody),
  });

  const response = await queryPost(internalRequest as unknown as NextRequest);

  // /api/query answers failures as {error: "text", code}. OpenAI SDKs read
  // error.message from an {error: {message, type, code}} object, so re-shape
  // it: the status, message, code, Retry-After and request_id all survive.
  if (!response.ok) {
    // Every failure carries an id the caller can quote to us, even if they sent none.
    return toOpenAiErrorResponse(response, req.headers.get("x-request-id") || crypto.randomUUID());
  }

  const decision = response.headers.get("x-multillm-decision");
  // Same id the internal handler echoed in x-request-id, so a streamed answer
  // can be traced the same way a JSON one can.
  const requestId = response.headers.get("x-request-id") || crypto.randomUUID();

  if (internalBody.stream) {
    // The upstream SSE body is already a valid text/event-stream. We re-wrap
    // each `token` event as an OpenAI delta frame so the official SDKs can
    // consume it. `status` events are progress-only and dropped. The `done`
    // event becomes the terminal chunk, with a token-usage estimate.
    //
    // The body is read here exactly once -- it is NOT also handed to the
    // returned Response, which would consume it a second time and yield
    // zero chunks to the caller.
    const reader = response.body!.getReader();
    const encoder = new TextEncoder();
    const promptTokens = estimateTokens(internalBody.prompt as string);

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const decoder = new TextDecoder();
        let buffer = "";
        let seq = 0;
        let streamedText = "";
        let finished = false; // saw the terminal `done` event
        let failed = false; // emitted an error frame
        const created = Math.floor(Date.now() / 1000);
        const push = (obj: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        };
        const chunk = (delta: Record<string, unknown>, finishReason: string | null, extra: object = {}) => ({
          id: `chatcmpl-${requestId}-${++seq}`,
          object: "chat.completion.chunk",
          created,
          model: requestedModel,
          choices: [{ index: 0, delta, finish_reason: finishReason }],
          ...extra,
        });
        // OpenAI reports a mid-stream failure as a bare {error} frame, which
        // its SDKs raise as an exception -- unlike an empty finished answer,
        // which they would silently accept as a (blank) success.
        const fail = (message: string) => {
          failed = true;
          push({ error: { message, type: "server_error" } });
        };

        // The first chunk carries the assistant role, as OpenAI's does; some
        // clients build the message from it.
        push(chunk({ role: "assistant", content: "" }, null));

        try {
          read: while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let sep: number;
            while ((sep = buffer.indexOf("\n\n")) !== -1) {
              const raw = buffer.slice(0, sep);
              buffer = buffer.slice(sep + 2);
              const line = raw.split("\n").find((l) => l.startsWith("data:"));
              if (!line) continue;
              let ev: any;
              try {
                ev = JSON.parse(line.slice(5).trim());
              } catch {
                continue;
              }
              if (ev.event === "token" && ev.text) {
                streamedText += ev.text;
                push(chunk({ content: ev.text }, null));
              } else if (ev.event === "redacted") {
                // The ensemble replaced the text so far (privacy redaction).
                // Already-sent deltas can't be recalled; track the replacement
                // so the usage estimate reflects the final text.
                streamedText = ev.text || "";
              } else if (ev.event === "error") {
                fail(ev.detail || ev.code || "The ensemble stream failed.");
                break read;
              } else if (ev.event === "done") {
                finished = true;
                const completionTokens = estimateTokens(typeof ev.answer === "string" ? ev.answer : streamedText);
                push(
                  chunk({}, "stop", {
                    usage: {
                      prompt_tokens: promptTokens,
                      completion_tokens: completionTokens,
                      total_tokens: promptTokens + completionTokens,
                    },
                  })
                );
              }
            }
          }
          if (!finished && !failed) fail("The stream ended before the answer was complete.");
        } catch (err) {
          if (!failed) fail((err as Error).message || "The stream was interrupted.");
        } finally {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        ...CORS_HEADERS,
        ...(decision ? { "x-multillm-decision": decision } : {}),
        ...(requestId ? { "x-request-id": requestId } : {}),
      },
    });
  }

  const data = await response.json();
  // ~4 chars/token, the same heuristic providerCost.ts uses everywhere else.
  const promptTokens = estimateTokens(internalBody.prompt as string);
  const completionTokens = estimateTokens(data?.answer);
  const usage = {
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: promptTokens + completionTokens,
  };

  return NextResponse.json(
    {
      id: data?.request_id ? `chatcmpl-${data.request_id}` : `chatcmpl-${crypto.randomUUID()}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: requestedModel,
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: typeof data?.answer === "string" ? data.answer : "",
          },
          finish_reason: "stop",
        },
      ],
      usage,
      // MultiLLM-specific extras, namespaced so OpenAI SDKs ignore them.
      _multillm: {
        routing: data?.routing ?? null,
        providers_used: data?.metrics?.providers_used ?? [],
        provider_failures: data?.provider_failures ?? [],
        top_score: data?.metrics?.accuracy ?? null,
        request_id: data?.request_id ?? null,
        provider_source: data?.provider_source ?? null,
        cache: data?.cache ?? null,
      },
    },
    {
      headers: {
        ...CORS_HEADERS,
        ...(response.headers.get("x-multillm-cache") ? { "x-multillm-cache": response.headers.get("x-multillm-cache")! } : {}),
        ...(decision ? { "x-multillm-decision": decision } : {}),
        ...(data?.request_id ? { "x-request-id": data.request_id } : {}),
      },
    }
  );
}

# Proposed README (draft)

This file is a **proposal**. It does not replace the real `README.md` in the repo root. Copy the README section below into `README.md` yourself when you are happy with it, after resolving each `[PLACEHOLDER]` and checking each statement still matches the code.

## GitHub repo description (limit 350 characters; this is 237)

```
Send one prompt to several LLMs in parallel, score the candidates, get one merged answer. Tolerates provider failures (partial ensembles, reported in provider_failures). SSE streaming, OpenAI-compatible endpoint. Next.js + Python. Alpha.
```

Website field: [PLACEHOLDER: final public URL, the same one used in every post]

## GitHub topics (max 20; all lowercase)

```
llm
llm-ensemble
multi-model
openai-compatible
fault-tolerance
circuit-breaker
rate-limiting
server-sent-events
nextjs
typescript
python
supabase
ai-api
```

Do not add `chatgpt`, `gpt-4`, `claude` or other model names as topics unless you actually integrate them as named providers and want to be found under them. The current providers are OpenAI-compatible endpoints (including OpenRouter), Gemini, Mistral and Groq. [PLACEHOLDER: confirm which are live in production.]

---

## README.md proposal starts here

# MultiLLM

Send one prompt to several LLMs in parallel, score each answer, and get one merged answer back. If some providers fail but at least one answers, you still get a response, and a `provider_failures` field says which providers failed and why.

**Status: alpha.** One developer, in early use. Billing is manual (see [Plans and limits](#plans-and-limits)). Expect rough edges.

- Try it without signing up: [PLACEHOLDER: final URL] (rate limited)
- Docs: [PLACEHOLDER: final URL]/docs
- [Write-up with method and results](PLACEHOLDER-link-to-devto-article) *(remove this line if the article is not published or has no real results)*

## What it does

1. **Parallel query.** The prompt goes to several models at once: 4 by default in Fast mode, up to 8 in Deep mode (`bot_count` is clamped to 2-8). Some prompt categories are routed to only 2-3 models.
2. **Scoring.** Each candidate gets a score for source support, bias and clarity (0 to 1). These are heuristics (optionally blended with a small learned scorer). They rank candidates against each other. They are not a measure of factual correctness.
3. **De-duplication.** Near-identical candidates (token overlap of 0.85 or more, configurable) are collapsed before synthesis.
4. **Synthesis.** One model call merges the remaining candidates into a single answer.
5. **Transparency.** The API response includes every individual model's answer and scores (`_candidates`), which providers contributed (`metrics.providers_used`), and what failed (`provider_failures`). An `x-multillm-decision` response header shows how the request was routed.

## Failure handling

| Situation | What happens |
|---|---|
| A key is rate limited (429) | That key is put on cooldown for its `Retry-After` (capped at 1 hour by default; repeat offences escalate) and another key is used |
| A provider returns 3 consecutive 408/5xx failures | A provider-wide breaker opens for 60 seconds (both numbers are environment-tunable defaults), so it stops consuming keys |
| Some models fail, at least one answers | HTTP 200, partial ensemble, `provider_failures` lists each failed call with a reason: `timeout`, `rate_limited` or `error` |
| Every remote provider fails | HTTP 503 (or an `error` event on a stream) |

A request that fails still costs one credit, because the credit is taken when the request is accepted. An answer built from one surviving model is less cross-checked than one built from four. The response tells you; it does not hide it.

## Quick start (hosted)

No account needed. Anonymous requests are limited to 3 per minute per IP, plus a shared daily cap across all anonymous traffic:

```bash
curl [PLACEHOLDER: final URL]/api/query \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What are the tradeoffs of microservices?"}'
```

With an API key (create one in Dashboard, API Keys; keys start with `mllm_`):

```bash
curl [PLACEHOLDER: final URL]/api/query \
  -H "Authorization: Bearer $MULTILLM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What are the tradeoffs of microservices?", "mode": "deep"}'
```

A request takes roughly 10-30 seconds. Set a client timeout of at least 60 seconds, or use streaming. There is no official SDK yet; it is plain JSON over HTTPS.

### Request fields (`POST /api/query`)

| Field | Notes |
|---|---|
| `prompt` | Required |
| `mode` | `"fast"` or `"deep"` |
| `stream` | `true` returns server-sent events |
| `bot_count` | 2-8 |
| `deep_review` | Extra cross-check call plus a confidence score. Pro and Enterprise only; ignored elsewhere |
| `privacy_redaction` | On by default |
| `local_only` | Use the small on-server model; no calls to outside providers |
| `project_id` | Tag the query to a client project |
| `providers_only` | Allowlist of provider name fragments, e.g. `["openai", "gemini"]`. Fails with 400 if none match |
| `max_cost_usd`, `max_latency_ms` | **Accepted but not enforced yet** |

### Streaming

`"stream": true` returns `text/event-stream` with `status` events (`querying_models`, `scoring_candidates`, `synthesizing`, and `deep_review` when it runs), `token` events, an optional `redacted` event that replaces the text so far, and a final `done` event with the candidates, scores and sources. Errors after the stream starts arrive as an `error` event. See the docs page on streaming for parsing examples.

### OpenAI-compatible endpoint

`POST /v1/chat/completions` and `GET /v1/models`. Use any OpenAI SDK by changing the base URL and key. The `model` field selects a strategy:

| Model | Meaning |
|---|---|
| `multillm/fast` | Fast mode. Default when omitted or unrecognized |
| `multillm/deep` | Deep mode |
| `multillm/code` | Deep mode with a hint that biases selection toward code-focused candidates |

| OpenAI feature | Status |
|---|---|
| `messages` | Supported (flattened into one prompt with role prefixes) |
| `stream: true` | Supported |
| `usage` | Estimated (about 4 characters per token) |
| `tools` / function calling | **Not supported** |
| `response_format` (JSON mode) | **Not supported** |
| `temperature`, `top_p`, `max_tokens` | **Ignored** |

MultiLLM-specific metadata is in the `x-multillm-decision` header and a `_multillm` field on the response.

[PLACEHOLDER: a `/v1/*` rewrite to `/api/v1/*` now exists in `next.config.js` and works on a local production build. Confirm `curl <site>/v1/models` works on production once it is redeployed, before publishing the README.]

## Features

- **Fast and Deep modes.** Fast is a small ensemble; Deep a larger one (and a Deep Review step on Pro/Enterprise).
- **Privacy redaction (on by default).** Regex-based masking of OpenAI-style API keys, emails, US SSNs, card numbers and phone numbers, before a prompt leaves for any provider, and on answers coming back. It is pattern matching, not a guarantee. Do not rely on it for regulated data. Prompts are forwarded to the model providers.
- **Local-only mode.** A tiny model (about 1.4M parameters, trained from scratch in this repo) answers on MultiLLM's own servers, with at most 2 bots, and no calls to outside providers. It is not on your device and its answers are rough. It was trained on Q&A about MultiLLM itself, so it is not a general-purpose model.
- **Client projects.** Tag queries with a `project_id` so analytics can report per client.
- **Teams.** Invite members who share the owner's plan, credits and projects (owner and admin can manage members, projects and API keys).
- **Query history and analytics** for signed-in and API-key requests. Anonymous requests are not stored against an account.
- **Bring your own provider keys.** Supported in the backend (keys are encrypted at rest). There is no self-service screen for adding them yet; it is arranged by email.

## Plans and limits

All numbers below are read from the code (`planLimits.ts`, `credits.ts`, `rateLimiter.ts`).

| | Anonymous | Free | Pro | Enterprise |
|---|---|---|---|---|
| Requests per minute | 3 per IP (plus a shared daily cap, default 200) | 10 | 100 | 1,000 |
| Credits per 30 days | n/a | 100 | 10,000 | 100,000 (higher on request) |
| Active client projects | n/a | 5 | 25 | unlimited |
| Team seats | n/a | 1 | 5 | unlimited |

Each request costs one credit, taken when the request is accepted. There is no payment processor: plan changes are arranged by email. Prices on the pricing page are placeholders until final pricing is set. [PLACEHOLDER: remove this sentence once final prices are set.]

## What is not supported or not finished

- No `tools` / function calling and no `response_format` on the OpenAI-compatible endpoint; sampling parameters are ignored.
- `max_cost_usd` and `max_latency_ms` are accepted but not enforced.
- The web app shows the merged answer, and a "See all model answers" panel lists each model's own answer with its scores. (Provider failures and the routing decision are shown live but are not stored in History.)
- No official SDK.
- No self-serve billing and no self-service screen for your own provider keys.
- Citations (`[S1]`, ...) point at a small local knowledge base of short markdown files about MultiLLM itself, so for general questions expect few or no meaningful citations.
- No benchmark shows the merged answer is more accurate than the best single model. [PLACEHOLDER: link to real results if/when the experiment is published; otherwise leave this line.]
- The `pip install multillm-ensemble` command in the current README should not be used until the package is actually published. It returned 404 on PyPI on 2026-11-18. [PLACEHOLDER: re-check before publishing; if it is live, say so; if not, keep the install-from-source instructions below.]

## Run it yourself

### Web app (Next.js)

```bash
cd vercel-deployment
npm install
cp .env.example .env.local
npm run dev
```

There is no demo mode: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` (a staging or local Supabase project) for auth and persistence. Without them sign-in is unavailable; anonymous queries still work. Provider keys (set at least one for remote answers): `OPENAI_API_KEY`, `GEMINI_API_KEY`, `MISTRAL_API_KEY`, `GROQ_API_KEY`. See `vercel-deployment/.env.example` for the rest, including `ANON_DAILY_QUERY_CAP`, `DAILY_PROVIDER_SPEND_CAP_USD` and the optional Upstash Redis settings for shared rate limiting. Without Redis the rate limiter is per process, so limits are not shared across serverless instances.

[PLACEHOLDER: confirm these steps work on a clean machine, including the Python ensemble service the Next.js app calls (`api/query-ensemble`), before you tell people they can self-host. Until then, do not say "self-hostable".]

### Python CLI and tiny models (from source)

```bash
pip install -e .          # installs the `multillm` command; depends on torch, so it is large
multillm "How does a multi-LLM ensemble work?"
python3 ensemble_demo.py --sources "Your question here"    # same demo without installing
```

Train the small models from scratch (no downloads, no API keys):

```bash
python3 -m train.dataset
python3 -m train.train
python3 -m train.eval_generator
```

### Tests

```bash
cd vercel-deployment && npm test && npm run typecheck
pytest -q
```

[PLACEHOLDER: run these and paste the real pass counts only if you want to quote them. The in-app test-results page quotes its own numbers; check they are current.]

## Repo layout

```
ai_client.py              Ensemble engine: parallel bots, scoring, synthesis, key rotation, breakers
prompt_router.py          Routes prompt categories to a bot count and persona set
local_models.py           Trained-model integration (offline candidate + scorer)
ensemble_demo.py          CLI demo (offline without keys)
train/                    Tiny generator + scorer, trained from scratch
knowledge_sources/        Small local docs used for retrieval and citations
tests/                    Python tests
vercel-deployment/        Next.js app: UI, docs, auth, API keys, credits, rate limits, /api/query, /v1
```

## Known limits, in one place

Slow (roughly 10-30 s per request). Costs more than a single model call (one call per bot plus synthesis; Deep Review adds one). The score is a heuristic. The synthesis step can drop or distort a claim. Redaction misses things. Agreement between models is not proof, because models share training data and failure modes.

## Contributing

[PLACEHOLDER: write this only if you want contributions. State what you will review and how fast. Do not promise a response time you cannot keep.]

## License

MIT. See `LICENSE`.

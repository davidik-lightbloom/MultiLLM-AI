# Show HN

Target: Tuesday 2026-12-01, 14:00 Budapest (13:00 UTC, 08:00 ET). Not Thanksgiving week (Nov 26).
Re-read the current Show HN guidelines right before posting. Do not ask anyone to upvote, and do not share the HN link with friends to "help".

## Title (limit 80 characters, counted)

Recommended (78):
`Show HN: MultiLLM - one answer from several LLMs, keeps working when one fails`

Alternatives:
- (79) `Show HN: MultiLLM - one answer from several LLMs that survives provider outages`
  Weaker: "survives outages" overstates; if all providers fail you get a 503.
- (76) `Show HN: MultiLLM - merge several LLMs' answers; tolerates provider failures`

## URL line

- Submit the live app URL: [PLACEHOLDER: final public URL, no tracking parameters]. Show HN expects something people can try; the homepage has a no-signup box.
- Do not submit the GitHub repo as the URL unless the repo is the product. Put the repo link in the first comment.
- Before posting, confirm the anonymous demo works from a fresh browser. It is capped at 3 requests/min per IP and a shared daily cap (default 200). A spike can exhaust it in minutes, so raise `ANON_DAILY_QUERY_CAP` and set `DAILY_PROVIDER_SPEND_CAP_USD` deliberately (see calendar.md), and make sure the cap message is friendly.

## First comment (post immediately after submitting)

Hi HN, I'm the author. [PLACEHOLDER: one line on who you are / why you built this, e.g. what outage or rate limit bit you first]

**The problem.** If an app depends on one LLM provider, then that provider's rate limits, 5xx errors and quota exhaustion are your outages. And a single model's answer hides the places where models disagree.

**What it does.** MultiLLM sends a prompt to several models in parallel (4 in Fast mode by default, up to 8 in Deep), scores each candidate for source support, bias and clarity, drops near-duplicate candidates, and uses one synthesis step to merge the result into a single answer. If some providers fail but at least one answers, you still get a normal 200 response; `provider_failures` tells you who failed and why (timeout, rate_limited, error). Rate-limited keys are put on cooldown (honouring Retry-After), and after 3 consecutive 408/5xx failures a provider is skipped for 60 s (both defaults, configurable) so a struggling provider doesn't eat the whole key pool. The API returns every individual model answer with its scores (`_candidates`), and an `x-multillm-decision` header shows how the request was routed.

Try it without an account: [PLACEHOLDER: final URL]. API docs: [PLACEHOLDER: URL]/docs. Code (MIT license file in the repo): https://github.com/davidik-lightbloom/MultiLLM-AI

**Known limits, so you don't have to find them:**
- It is slow: roughly 10-30 s per request, because several models answer and then a synthesis step runs. Streaming is supported so text appears as it is written.
- It costs more than one model: N candidate calls plus a synthesis call (Deep Review on paid plans adds one more).
- The score is a heuristic, not a correctness measure. `metrics.accuracy` is the top candidate's score for source support, bias and clarity. I have not run a benchmark showing the merged answer is more correct than the best single model. [PLACEHOLDER: link to real results if/when the benchmark exists, otherwise leave this sentence as is]
- Citations point at a small local knowledge base (a few short markdown files about the project itself). For general questions, expect few or no meaningful citations.
- "Several models" means bots spread over whichever providers are configured. Some prompt categories are routed to only 2-3 bots. Providers at the time of writing: OpenAI-compatible endpoints (including OpenRouter), Gemini, Mistral, Groq. [PLACEHOLDER: which are live in production today]
- Privacy redaction is regex-based (OpenAI-style keys, emails, US SSNs, card and phone numbers). It will miss things. Prompts are forwarded to the providers; signed-in requests are also saved to the account's history.
- Local-only mode is a tiny from-scratch model (~1.4M parameters) that runs on my servers and only knows about MultiLLM itself. It is a curiosity, not a private replacement for a real model.
- The anonymous demo is rate limited (3/min per IP plus a shared daily cap). Paid plans are handled by email; there is no checkout yet. No official SDK; it is plain JSON over HTTPS.

**One question for you:** if you run production LLM calls with a fallback today, which failures hurt you that a breaker on 408/5xx/429 would not catch (empty responses, truncated output, slow-but-200, quality regressions)? That is what I'd like to handle next.

I'll be here to answer questions.

## Reply cheat-sheet (honest answers; edit to match reality on the day)

**"Why not just use one good model?"**
For many tasks you should. This is for cases where you want to survive a provider failing, or want to see where models disagree. I don't have data showing a merged answer beats the best single model, and I won't claim it. [PLACEHOLDER: add results from the N-questions experiment if run]

**"Why not Open WebUI?"**
I haven't compared feature by feature, so I won't claim to be better. Open WebUI is a self-hosted chat front end. MultiLLM is API-first: one request in, one merged answer out, with the per-model candidates and failures in the response. If you want to chat and pick between models yourself, a chat UI fits better.

**"Why not OpenRouter?"**
OpenRouter routes your request to a model. MultiLLM asks several models and merges the answers. They are complementary: an OpenRouter key can be one of the providers MultiLLM calls (the default OpenRouter slot uses a free-tier model, so it keeps working without account credit).

**"What does fan-out cost?"**
At least one call per bot (4 by default in Fast, up to 8 in Deep) plus a synthesis call; Deep Review adds one. A UI estimate is shown before you send, but it is a ballpark. Cost is bounded by a fixed candidate count and, if `DAILY_PROVIDER_SPEND_CAP_USD` is set in production, a daily provider spend cap on my side. [PLACEHOLDER: confirm the cap is set before saying this] Each request costs one credit regardless of how many calls it makes. [PLACEHOLDER: measured average cost per query, if you have it]

**"Which providers does my data go to?"**
The prompt goes to the providers that answer it (OpenAI-compatible endpoints, Gemini, Mistral, Groq at time of writing) and is subject to their terms. With redaction on (default) emails, API keys, SSNs, card and phone numbers are masked first, by regex only. Signed-in and API-key requests are saved to your history; anonymous requests are not saved against an account. You can delete your account and data from Settings. Privacy details: [site]/privacy. [Re-read that page before posting: it is a draft written from the code and has not had a legal review.]

**"Is it open source?"**
The GitHub repo is public and contains an MIT LICENSE file. The hosted service is run by me. [PLACEHOLDER: confirm self-hosting instructions work on a clean machine before saying "you can self-host"]

**"Is the privacy redaction enough for sensitive data?"**
No. It is pattern matching and the docs say not to rely on it for regulated data.

**"Is the scoring just vibes?"**
It's a heuristic: source support (citation and token overlap), bias (absolute-word penalty, framing) and clarity (length/structure), optionally blended with a small learned scorer. It ranks candidates relative to each other. It is not a truth detector, and I'd treat it as a signal for deciding what to look at.

**"The merge could just launder a wrong majority."**
Yes, it can. Models share training data and failure modes, so agreement is not proof. That's why the individual candidates and `provider_failures` are in the response: you can inspect or threshold on them.

**"Doesn't a synthesis step add its own errors?"**
Yes. It's one more model call that can drop or distort a claim. I have no measurement of how often. [PLACEHOLDER: result if measured]

**"How does failure handling actually work?"**
Per key: a rate-limited key is sidelined for its Retry-After (capped at an hour), with escalating cooldowns on repeat failures. Per provider: 3 consecutive 408/5xx failures opens a breaker for 60 s. Per request: if at least one model answers you get a partial result; if every remote provider fails you get a 503 (or a stream error event). Note the credit is spent when the request is accepted, so a failed request still costs one credit.

**"Why is it so slow?"**
Parallel calls are bounded by the slowest candidate, then synthesis runs after. Use `stream: true` so the answer appears as it is written. Fast mode is cheaper and quicker than Deep.

**"What's the local-only mode?"**
A tiny from-scratch model (about 1.4M parameters) on my servers, trained on Q&A about MultiLLM itself. It makes no outside provider calls, but it isn't on your device and its answers are rough. The project's own test-results page says it learned the style of answers, not fluent prose.

**"Do you have benchmarks?"**
Not for answer quality. The test-results page covers unit tests and a scorer evaluated against the project's own synthetic labels, which says nothing about real-world answer quality. [PLACEHOLDER: link to the N-questions write-up if published]

**"Pricing?"**
Free tier (100 queries per 30 days) and paid plans that are arranged by email. Amounts on the pricing page are [PLACEHOLDER: confirm final pricing; the code marks them as placeholders].

**Hostile or low-effort comments:** answer once, factually, then move on. Never argue about votes or flags and don't ask anyone to counter them.

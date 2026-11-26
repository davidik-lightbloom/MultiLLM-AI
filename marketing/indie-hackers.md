# Indie Hackers — build-in-public launch post

Before posting: check current promotion/link rules and select the most accurate topic. Disclose that you are the maker. This is a build-in-public post, not an ask for votes.

## Title

I built a multi-LLM fallback layer because one provider's outage was my outage

## Post

I kept coming back to the same uncomfortable dependency in LLM products: if one provider has a bad hour, then my feature has a bad hour.

Retries help with a transient problem. A fallback model helps when I made the right call quickly. But I also wanted to see where models disagree, instead of receiving one answer and treating it as settled.

So I built MultiLLM.

A request goes to several models in parallel. Each candidate is scored for source support, bias and clarity; near-duplicates are removed; then one synthesis call produces the answer. The API includes the individual candidates, their scores, which providers were used and a `provider_failures` list.

The reliability behaviour is the part I cared about most:

- A rate-limited key is put on cooldown and the system can rotate to another key.
- Three consecutive provider-wide failures (408/5xx) open a 60-second breaker by default, so it stops spending keys against a provider that appears unhealthy.
- If one or more models answer, the API returns a partial ensemble and tells you which calls failed. If every remote provider fails, it returns a 503 instead of inventing an answer.
- The routing decision is returned in an `x-multillm-decision` header.

I tried to be explicit about what this does *not* solve:

- It does not make an answer correct. The score is a relative ranking signal, not a truth probability.
- I have not run a benchmark proving the merged answer is better than the best single model. [PLACEHOLDER: link to real benchmark/write-up, if run]
- More models means more cost and latency. The docs estimate roughly 10-30 seconds; Fast uses 4 bots by default and Deep can use up to 8, then there is a synthesis call.
- Privacy redaction is regex-based, not a guarantee. Prompts still go to the providers that answer them.
- The tiny local-only model is a small from-scratch model on my servers, for MultiLLM-related prompts; it is not a general private local model.

There is a no-signup demo, but it is deliberately rate limited: [PLACEHOLDER: final URL]. The repo is public with an MIT license file: https://github.com/davidik-lightbloom/MultiLLM-AI

What I am working on before I try to get broader attention:

1. A real side-by-side candidate view in the web app. The API already returns candidates; the UI needs to make disagreement useful. [PLACEHOLDER: only retain if this is actually planned]
2. A transparent, reproducible comparison on a fixed set of prompts — not a hand-picked screenshot set.
3. Better operational reporting: how often calls were partial, which breaker fired, and whether the user got enough candidates to trust the result.

If you use LLM APIs in production: what do you count as a real answer under partial failure? Is one surviving provider useful, or should the product ask the user to retry below a candidate threshold?

## Follow-up template (24-48 hours later; only post if you have real data)

Update: [PLACEHOLDER: date]. I received [PLACEHOLDER: exact number] comments and changed [PLACEHOLDER: exact change].

What surprised me: [PLACEHOLDER: actual learning].

Still unresolved: [PLACEHOLDER: actual open issue].

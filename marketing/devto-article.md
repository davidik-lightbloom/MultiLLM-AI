---
title: "I sent the same [PLACEHOLDER: N] prompts to several LLMs and to a merge layer. Here is what I measured."
published: false
description: "A reproducible comparison of individual LLM answers against one merged answer, plus what happened when providers failed. Author disclosure: I built the merge layer."
tags: ai, llm, api, python
---

> **DRAFT - do not publish until every `[PLACEHOLDER: ...]` is replaced with a real result.**
> Run `grep -n PLACEHOLDER devto-article.md` before publishing; the output must be empty.
> If the real results are unflattering, publish them anyway. That is the point of the article.
> Re-read dev.to's current rules on self-promotion before posting; they are not quoted here.

I build on LLM APIs, and I also built a tool called MultiLLM (disclosure: I am the author, and this article is about it). It sends one prompt to several models in parallel, scores each answer, and merges them into one. I have a belief about it ("a merged answer is more robust than any single model's answer") that I had never tested. This article is the test, and a description of how to repeat it yourself.

I will say up front what I am **not** claiming: I am not claiming merged answers are generally better, and the numbers below are from [PLACEHOLDER: N] prompts that I chose, which is a small sample.

## What was tested

MultiLLM exposes `POST /api/query`. For each request it:

1. Sends the prompt to several models in parallel (4 by default in Fast mode, up to 8 in Deep; `bot_count` is clamped to 2-8).
2. Scores each candidate on source support, bias and clarity (heuristics, 0 to 1).
3. Drops near-duplicate candidates (by default, token overlap of 0.85 or more).
4. Runs one synthesis call that merges the rest into a single answer.

The response contains the merged `answer`, every individual model answer in `_candidates` (with its scores), `metrics.providers_used`, and `provider_failures`. That last point makes this experiment cheap: **one request gives me both the merged answer and the individual models' answers to compare it with.** I did not have to call each provider myself.

Things worth knowing before trusting any number here:

- The score (`metrics.accuracy`, the top candidate's total score) measures source support, bias and clarity. It is not a correctness measure, and I treat it as one of the things being tested, not as ground truth.
- Citations (`[S1]`, ...) point at a very small local knowledge base of short markdown files about MultiLLM itself. For general questions, expect few or no citations. I did not count citations as evidence of quality.
- The merge is itself an LLM call. It can drop or distort a claim that a candidate got right.

## Methodology

I wrote this down before running anything, and committed the prompt file before I saw any output ([PLACEHOLDER: link to the commit / gist containing `prompts.json`]).

**Prompt set.** [PLACEHOLDER: N] prompts across these categories. Roughly half have an answer I can check against a source, so correctness is not only opinion.

| Category | Count | Why it is in the set | How I judge it |
|---|---|---|---|
| Checkable factual question | [PLACEHOLDER] | Has a verifiable answer | Correct / partly correct / wrong against [PLACEHOLDER: reference source] |
| Contested or ambiguous question | [PLACEHOLDER] | Where models are likely to disagree | Does the answer represent the disagreement fairly (blind rating, rubric below) |
| Code / technical explanation | [PLACEHOLDER] | Common real use | Blind rating; code run if it contains code |
| Reasoning with a known answer | [PLACEHOLDER] | Objective check | Right / wrong |
| Question about MultiLLM itself | [PLACEHOLDER] | The only case where citations can point at real sources | Citation correctness |

The two prompts that appear in MultiLLM's own docs ("What are the tradeoffs of microservices?", "Compare REST and gRPC") are examples of the open-ended style. [PLACEHOLDER: list the actual prompt text in an appendix or link the file.]

**Runs.**
- Date and time of the run: [PLACEHOLDER: date, time, timezone]. Deployed commit: [PLACEHOLDER: git SHA]. Base URL: [PLACEHOLDER].
- Providers live at the time: [PLACEHOLDER: read `GET /api/query`, which lists the configured providers].
- Each prompt run once in Fast mode and once in Deep mode, default `bot_count`, redaction on (default). Deep Review off. Any retries are listed, not hidden.
- Requests were made with a Free-plan API key, spaced to stay under the Free rate limit of 10 requests per minute. Each request costs one credit; the Free plan has 100 credits per 30 days, so [PLACEHOLDER: N x 2] credits for this run.

**Rating.**
- Each prompt's answers (every candidate plus the merged answer) were shuffled and labelled A, B, C, ... so the rater could not tell which was merged. [PLACEHOLDER: who rated, how many raters. If one rater, say so. If the author rated, say so, because the author is biased.]
- Rubric, 1 to 5 each: correctness, completeness, clarity. For checkable questions, correctness is anchored to the reference source. [PLACEHOLDER: paste the rubric you actually used.]
- "Merged wins" means the merged answer's total was strictly higher than the best individual candidate's. Ties are reported as ties.
- If you also use an LLM as a judge, report it separately and say which model. Be aware that the merge step is an LLM, and LLM judges can prefer text that resembles their own style, so I would not use it as the main number.

**What I recorded per request:** HTTP status, `request_id`, `metrics.latency_s`, `metrics.providers_used`, `provider_failures`, every candidate's four scores and text, the merged answer, `routing`.

## Reproduce it

This is the script. It reads a `prompts.json` (`[{"id": "...", "category": "...", "text": "..."}]`), calls the documented API, and saves the raw responses. Set `MULTILLM_BASE_URL` to the deployment you are testing and `MULTILLM_API_KEY` to a key from the dashboard.

```python
# run.py  (usage: python run.py fast | python run.py deep)
import json, os, sys, time
import requests

BASE = os.environ["MULTILLM_BASE_URL"].rstrip("/")
KEY = os.environ["MULTILLM_API_KEY"]
MODE = sys.argv[1] if len(sys.argv) > 1 else "fast"   # "fast" or "deep"

prompts = json.load(open("prompts.json"))
results = []

for p in prompts:
    body = {"prompt": p["text"], "mode": MODE}
    for attempt in range(2):                       # one retry, only for 429/503
        resp = requests.post(
            f"{BASE}/api/query",
            headers={"Authorization": f"Bearer {KEY}"},
            json=body,
            timeout=90,                            # answers take roughly 10-30 s
        )
        if resp.status_code in (429, 503) and attempt == 0:
            time.sleep(int(resp.headers.get("Retry-After", 5)))
            continue
        break
    rec = {"id": p["id"], "category": p["category"], "mode": MODE,
           "status": resp.status_code, "request_id": resp.headers.get("x-request-id")}
    if resp.ok:
        d = resp.json()
        rec.update(
            answer=d["answer"],
            latency_s=d["metrics"]["latency_s"],
            providers_used=d["metrics"]["providers_used"],
            provider_failures=d["provider_failures"],
            candidates=d["_candidates"],
            routing=d["routing"],
        )
    else:
        rec["error_body"] = resp.text[:500]
    results.append(rec)
    time.sleep(7)                                  # stay under 10 requests/min (Free plan)

json.dump(results, open(f"raw_{MODE}.json", "w"), indent=2)
```

And a blinding helper so the rater cannot see which answer is the merged one:

```python
import json, random
raw = json.load(open("raw_fast.json"))
sheet, key = [], {}
for r in raw:
    if r["status"] != 200:
        continue
    items = [("merged", r["answer"])] + [(f'{c["provider_name"]}/{c["bot_name"]}', c["text"]) for c in r["candidates"]]
    random.shuffle(items)
    labels = "ABCDEFGHIJ"
    key[r["id"]] = {labels[i]: items[i][0] for i in range(len(items))}
    sheet.append({"id": r["id"], "answers": {labels[i]: items[i][1] for i in range(len(items))}})
json.dump(sheet, open("rating_sheet.json", "w"), indent=2)
json.dump(key, open("rating_key.json", "w"), indent=2)   # do not open until rating is done
```

Raw responses and ratings: [PLACEHOLDER: link to the repo or gist with `raw_*.json`, ratings and the key].

## Results

All tables below are placeholders. Do not fill them from memory or from a handful of cherry-picked runs; fill them from the saved files.

### 1. Run summary

| Item | Value |
|---|---|
| Prompts | [PLACEHOLDER] |
| Modes | Fast, Deep |
| Providers answering across the run | [PLACEHOLDER: from `providers_used`] |
| Requests with HTTP 200 | [PLACEHOLDER] / [PLACEHOLDER] |
| Non-200 responses, by status | [PLACEHOLDER] |

### 2. Reliability: what happened when providers failed

I did not simulate outages. This table counts only failures that actually occurred during the run, taken from `provider_failures`.

| Mode | Requests | Requests with at least one `provider_failures` entry | `timeout` | `rate_limited` | `error` | Requests where every provider failed (503) |
|---|---|---|---|---|---|---|
| Fast | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Deep | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |

If the failure count is zero, say so: "no provider failed during this run, so this run says nothing about failure handling." Failure handling is described below from the code and its tests, not from this run.

### 3. Quality: merged answer vs individual candidates (blind rating)

| Category | Prompts | Merged better than best candidate | Tie | Merged worse than best candidate | Merged better than median candidate |
|---|---|---|---|---|---|
| Checkable factual | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Contested / ambiguous | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Code / technical | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Reasoning, known answer | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| About MultiLLM itself | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| **All** | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |

Objective subset only (checkable factual + reasoning):

| Answer source | Correct | Partly correct | Wrong |
|---|---|---|---|
| Merged (Fast) | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Merged (Deep) | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Best single candidate (by human rating) | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
| Each provider, averaged across prompts it answered | [PLACEHOLDER: one row per provider] | | |

Interpretation, to be written after the numbers exist: [PLACEHOLDER: does the merge help, hurt, or make no visible difference? On how many prompts did it introduce an error that no candidate had? Quote at least one such case verbatim if it happened.]

### 4. Does the built-in score agree with a human?

| Question | Result |
|---|---|
| How often was the candidate with the highest `total_score` also the human's top-rated candidate? | [PLACEHOLDER] of [PLACEHOLDER] prompts |
| Correlation between `total_score` and human total rating (state the method) | [PLACEHOLDER] |

I expect this to be weak, because the score is a heuristic over source support, bias and clarity, not truth. The result is whatever it is.

### 5. Latency and cost

| Mode | Median `latency_s` | Slowest 10 percent | Credits used | Provider spend for the run |
|---|---|---|---|---|
| Fast | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER: from provider dashboards, not from MultiLLM's estimate] |
| Deep | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |

The docs say roughly 10 to 30 seconds per request; report what you measured, not that.

### 6. Disagreement cases

Cases where candidates disagreed on a fact, with what the merged answer did about it.

| Prompt id | What the candidates disagreed on | Which was right (with source) | What the merged answer said |
|---|---|---|---|
| [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |

Screenshot or paste of one real example: [PLACEHOLDER: image captured from the actual run].

## What the failure handling does (from the code, not from this run)

This part describes designed behaviour, which is checked by unit tests in the repo, not measured by the run above.

- **A rate-limited key** is put on cooldown for its `Retry-After` (capped at one hour by default), and the next key is used.
- **A provider that keeps failing** (3 consecutive 408/5xx failures, by default) is skipped for 60 seconds, so it does not burn through all your keys. Both numbers are environment-tunable.
- **If at least one model answers**, you get HTTP 200 and a partial ensemble; `provider_failures` lists each failed call with a reason of `timeout`, `rate_limited` or `error`.
- **If every remote provider fails**, you get a 503 (or an `error` event on a stream). A failed request still costs one credit, because the credit is taken when the request is accepted.

An answer built from one surviving model has been cross-checked less than one built from four. The API tells you that; it does not hide it.

## Limitations

- [PLACEHOLDER: N] prompts that I picked is a small sample. No statistical significance is claimed.
- [PLACEHOLDER: one rater / author rated] ratings are subjective.
- One run, one day, one set of providers. Providers change models without notice. [PLACEHOLDER: record the model names if the API exposes them; if it does not, say the exact models are unknown to me.]
- Fast and Deep are different ensemble sizes, not different models per se.
- Merging costs more and takes longer than calling one model.
- Prompts are forwarded to the model providers. Privacy redaction is regex-based (API keys, emails, US SSNs, card and phone numbers) and will miss things.

## Try it / use it

- Live app, no signup (rate limited to 3 requests per minute per IP, plus a shared daily cap): [PLACEHOLDER: final URL]
- Docs: [PLACEHOLDER: URL]/docs
- Code (MIT license file in the repo): https://github.com/davidik-lightbloom/MultiLLM-AI
- There is also an OpenAI-compatible endpoint (`/v1/chat/completions`, `/v1/models`, model aliases `multillm/fast`, `multillm/deep`, `multillm/code`). It does not support `tools` or `response_format`, and ignores `temperature` and `max_tokens`. [PLACEHOLDER: verify the real path with curl before publishing. The route file is at `src/app/api/v1/chat/completions/route.ts`, and no `/v1` rewrite was found in `next.config.js` or `vercel.json`, so the working URL might be `/api/v1/...`.]

## What I would like to know from you

If you run production LLM calls with a fallback today, which failures hurt that a breaker on 408/5xx/429 would not catch (empty responses, truncated output, slow-but-200, quality regressions)? And if you have a better way to rate merged-vs-single answers than blind rating on a small prompt set, I would like to hear it.

# Product Hunt

Launch: Thursday 2026-12-03. Product Hunt days start at 00:01 Pacific, which is 09:01 Budapest time. Be online from about 08:30 Budapest.
Re-read Product Hunt's current launch guidelines before scheduling (rules on asking for votes, maker accounts, and what counts as a launch change). Do not ask for upvotes and do not use extra accounts. Ask for feedback and questions instead.

## Tagline (limit 60 characters)

`One answer from several LLMs, even when a provider fails` (56)

Alternative: `One answer from several LLMs. Survives provider failures.` (57)

## Description (limit 260 characters)

`MultiLLM sends a prompt to several LLMs in parallel, scores the answers and merges them into one response. If a provider times out or is rate limited, you still get an answer plus a list of what failed. API-first. Try it free, no signup.` (237)

## Topics (confirm these exist in the picker)

Artificial Intelligence, Developer Tools, API, SaaS

## Pricing field

Free to try (anonymous, rate limited). Free account: 100 queries / 30 days. Paid plans are arranged by email, no self-serve checkout. [PLACEHOLDER: final plan prices; `src/lib/pricing.ts` marks the current amounts as placeholders]
Do not tick "free" if paid features are the main use. Describe it as it is.

## Links

- Website: [PLACEHOLDER: final URL]
- Docs: [PLACEHOLDER: URL]/docs
- Repo: https://github.com/davidik-lightbloom/MultiLLM-AI (public, MIT license file)

## Maker first comment

Hi Product Hunt, I'm [PLACEHOLDER: your name], the maker.

I build on LLM APIs, and my recurring problem was depending on one provider: a rate limit, a spent quota or a bad hour of 5xx errors, and the feature went down with it.

MultiLLM asks several models at once, scores each answer for source support, bias and clarity, drops near-duplicates, and merges the result into a single answer. If some providers fail but one answers, you still get a normal response, and `provider_failures` says who failed and why. Rate-limited keys go on cooldown, and a provider with 3 consecutive 408/5xx failures is skipped for 60 seconds so it doesn't eat the key pool.

Good to know before you try it:
- It takes roughly 10-30 seconds per answer, and costs more than a single call (one call per model plus a synthesis step).
- The score is a heuristic for ranking candidates, not a correctness check. I don't have benchmark data on whether the merged answer beats the best single model. [PLACEHOLDER: link to the "N questions" write-up if it is published]
- The API returns each model's own answer and scores. [PLACEHOLDER: add "the web app shows them side by side" only once the candidate view exists]
- Privacy redaction is regex-based and prompts go to the model providers.
- The free no-signup demo is rate limited.

What I'd most like feedback on: which failures (not just 429/5xx) have hurt you when you depend on an LLM API?

## Gallery shot list (only capture what really exists)

1. Hero: homepage with the prompt box and a finished answer. [PLACEHOLDER: capture from production]
2. Candidate comparison: several models' answers with scores, side by side. [PLACEHOLDER: requires the web UI candidate view; if it isn't built, use shot 3 instead]
3. API response: `curl` call and the JSON showing `_candidates`, `provider_failures` and `metrics.providers_used`. [PLACEHOLDER: a real response]
4. Partial-failure shot: a real response where `provider_failures` is non-empty but the answer still came back. [PLACEHOLDER: only if you can capture a real one; do not fake a failure, do not edit the JSON]
5. Fast vs Deep mode toggle, plus the pre-send cost estimate.
6. Docs page (Quickstart) and the response headers including `x-multillm-decision`.
7. Optional 30-60 s screen recording: type prompt, watch stages (querying, scoring, synthesizing), see the answer stream in. [PLACEHOLDER: capture]

## Launch checklist

- [ ] Account is real, has some history of participation, and the maker profile is complete.
- [ ] Final URL, docs and repo links work; the signup-free demo works; capacity checked (see calendar.md).
- [ ] No claim on the page that the site contradicts (see README.md "Do NOT say").
- [ ] Pricing section is honest (manual plan changes, placeholders resolved).
- [ ] Gallery images captured from production, text legible at thumbnail size.
- [ ] Thumbnail and tagline contain no unverified numbers.
- [ ] Maker comment ready to paste at launch.
- [ ] Wednesday 12-02 evening: schedule or confirm the launch for 00:01 PT.
- [ ] Launch day: reply to every comment and question, thank people for feedback, never ask for votes.
- [ ] Log every piece of feedback in a doc for the retro.

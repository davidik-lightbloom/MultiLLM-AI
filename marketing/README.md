# MultiLLM launch copy (drafts, nothing has been posted)

Positioning: **one answer from several models, and it keeps answering when a provider fails.**
The candidate comparison is the demo, not the pitch.

## Files

| File | Purpose |
|---|---|
| `show-hn.md` | Title options, first comment, objection reply cheat-sheet |
| `reddit.md` | Five tailored posts + per-sub notes (one sub per day) |
| `product-hunt.md` | Tagline, description, topics, maker comment, gallery, checklist (Thu 2026-12-03) |
| `indie-hackers.md` | Build-in-public launch post |
| `devto-article.md` | "I asked several models the same N questions" draft; all results are placeholders |
| `x-thread.md` | Thread skeleton, one example per tweet |
| `community-showcase.md` | Short Discord/Slack messages, EN + HU |
| `readme-draft.md` | Proposed GitHub README, repo description, topics (does NOT replace the real README) |
| `calendar.md` | 2026-11-18 to 2026-12-10 plan, launch-day hour by hour, retro |
| `video/` | Remotion project + 6 rendered videos in `video/out/`. Read `video/POSTING-GUIDE.md` first (production is stale; do not post until redeployed) |
| `research/market-research.md` | Budapest agency research (agent-compiled 2026-11-25, sourced, some items UNVERIFIED) |
| `agency-playbook.md` | Pilot offer template, outreach messages EN/HU, follow-up cadence, tracking |

## Facts you can state (each checked against code/docs on 2026-11-18)

- Prompt goes to several models in parallel (Fast: 4 bots by default; Deep: up to 8; range 2-8). Routing can narrow some categories to 2-3 bots. Source: `docs/api`, `prompt_router.py`.
- Each candidate is scored for source support, bias, clarity; near-identical candidates (token overlap >= 0.85 by default) are collapsed before one synthesis step. Source: `ai_client.py`.
- API returns every candidate (`_candidates`, with scores), `provider_failures` (reasons: timeout / rate_limited / error), `metrics.providers_used`, and an `x-multillm-decision` header.
- Failure handling: rate-limited keys are put on cooldown (honours Retry-After, capped 1 h); a provider-wide breaker opens after 3 consecutive 408/5xx failures for 60 s (defaults, env-tunable); if at least one model answers you get 200 with a partial ensemble; if every remote provider fails you get 503 / a stream `error` event.
- Latency is roughly 10-30 s per request (docs). A request costs one credit, taken up front.
- Plans: Free 100 credits/30 days, 10 req/min; Pro 10,000, 100/min; Enterprise 100,000, 1,000/min. Anonymous: 3 req/min per IP plus a shared daily cap (default 200). Paid plans are handled by email, there is no payment processor.
- Privacy redaction is regex-based (OpenAI-style keys, emails, US SSNs, card numbers, phone numbers) and on by default. Prompts are forwarded to providers. Signed-in/API-key requests are saved to the account history. Account deletion exists in Settings.
- Local-only mode uses a ~1.4M-parameter model trained from scratch, runs on MultiLLM's own servers (not the visitor's device), and is only meant for questions about MultiLLM itself.
- GitHub repo is public and contains an MIT LICENSE file.

## Do NOT say these until fixed (the site/code currently contradicts or cannot support them)

1. ~~"You see every candidate" in the web UI.~~ Now true in code: results have a "See all model answers" panel (and the History page and tools reuse it). It has only been verified against mocked data, so check it on production with real providers before you claim it.
2. "Ensembles don't hallucinate" (current landing page). Unsupported. Never repeat it.
3. ~~"Local mode: no data leaves this device".~~ Fixed on the landing page. Never say local mode runs on the visitor's device: it runs on MultiLLM's servers and makes no calls to outside providers.
4. "Zero-carbon", "sustainable". The emissions figure is an estimate from a fixed factor.
5. `pip install multillm-ensemble`. The package returned 404 on PyPI on 2026-11-18.
6. Any accuracy/quality improvement claim, or the scorer's 0.007 MAE as evidence of answer quality (it is measured against the project's own synthetic labels).
7. "Cited answer" as a strong claim. Citations point at a tiny local knowledge base (4 short markdown files about MultiLLM itself), so general questions will often have none.
8. Prices. `src/lib/pricing.ts` says the amounts are placeholders pending real EUR pricing.

## Before you post anything (checklist)

- [ ] Final public URL decided and set in `NEXT_PUBLIC_SITE_URL` (candidates: `https://www.multillm.link`, `https://vercel-deployment-liard-two.vercel.app`, README still says `multillm-three.vercel.app`). Use the same URL everywhere.
- [ ] Docs pages are committed and deployed (they were untracked in git on 2026-11-18).
- [ ] Every item in "Do NOT say" is fixed on the site or kept out of copy.
- [ ] Try-it-without-signup works end to end on the production URL, from a clean browser, on mobile.
- [ ] Anonymous limits sized for a traffic spike (see `calendar.md`); a visitor hitting the cap sees a clear message.
- [ ] Provider keys live in production; `providers_used` shows more than one provider on a real query.
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL` is a real inbox you watch.
- [ ] Privacy: a `/privacy` page now exists (written from what the code does; it makes no legal-compliance claims). **You must read it and have it reviewed before launch**, and decide whether you also want terms of service, which do not exist.
- [ ] Every number in every file is real, or still a `[PLACEHOLDER: ...]`. Grep for `PLACEHOLDER` before posting; none may remain in what you paste.
- [ ] You re-read each platform's current rules (HN Show HN guidelines, each subreddit's self-promotion rules and flair, Product Hunt launch guidelines, Indie Hackers, any Discord/Slack server rules). Rules change; these drafts do not quote them.
- [ ] You disclose that you are the author in every post.
- [ ] No upvote requests, no asking friends to vote, no extra or fake accounts, no cold DMs. Ask for feedback, not votes.
- [ ] One community per day, and you can stay online to answer for several hours after each post.
